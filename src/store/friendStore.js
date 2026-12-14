import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import { getNetBalance } from '@/utils/calculations'
import { useExpenseStore } from './expenseStore'
import { randomEmoji } from '@/utils/formatters'
import { normalizePhone } from '@/utils/contacts'
import { coerceCategoryName, PEOPLE_CATEGORY } from '@/utils/categories'

const TRACKED_MONEY_TYPES = ['expense', 'income', 'recovery', 'gift']

function normalizePeopleTransaction(transaction) {
  return TRACKED_MONEY_TYPES.includes(transaction.moneyType) ||
    transaction.category != null
    ? { ...transaction, category: PEOPLE_CATEGORY }
    : transaction
}

function expenseTypeForMoneyType(moneyType) {
  if (moneyType === 'recovery') return 'recovery'
  if (moneyType === 'gift') return 'expense'
  return moneyType
}

function defaultMoneyType(type) {
  if (type === 'gave') return 'expense'
  if (type === 'got') return 'expense'
  return 'none'
}

export const useFriendStore = create(
  persist(
    (set, get) => ({
      friends: [],
      transactions: [],

      hasFriendWithPhone: (phone) => {
        const key = normalizePhone(phone)
        if (!key) return false
        return get().friends.some((f) => normalizePhone(f.phone) === key)
      },

      hasFriendWithName: (name) => {
        const n = name.trim().toLowerCase()
        return get().friends.some((f) => f.name.trim().toLowerCase() === n)
      },

      reorderFriends: (fromIndex, toIndex) => {
        if (fromIndex === toIndex) return
        set((state) => {
          const friends = [...state.friends]
          if (
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= friends.length ||
            toIndex >= friends.length
          ) {
            return state
          }
          const [moved] = friends.splice(fromIndex, 1)
          friends.splice(toIndex, 0, moved)
          return { friends }
        })
      },

      addFriend: (data) => {
        const phone = data.phone || ''
        if (phone && get().hasFriendWithPhone(phone)) {
          return null
        }
        const friend = {
          id: uuid(),
          name: data.name.trim(),
          avatar: data.avatar || randomEmoji(),
          phone,
          email: data.email || '',
          createdAt: Date.now(),
        }
        set((state) => ({ friends: [friend, ...state.friends] }))
        return friend
      },

      updateFriendName: (id, name) => {
        const trimmedName = name.trim()
        if (!trimmedName) return null
        const friend = get().friends.find((f) => f.id === id)
        if (!friend) return null
        const updatedFriend = { ...friend, name: trimmedName }
        set((state) => ({
          friends: state.friends.map((f) => (f.id === id ? updatedFriend : f)),
        }))
        return updatedFriend
      },

      addFriendsFromContacts: (contacts) => {
        let added = 0
        let skipped = 0
        const newFriends = []
        const seenPhones = new Set()
        const seenNames = new Set()

        contacts.forEach((c) => {
          const name = c.name?.trim()
          if (!name) {
            skipped += 1
            return
          }
          const phone = c.phone || ''
          const phoneKey = normalizePhone(phone)

          if (phoneKey) {
            if (
              get().hasFriendWithPhone(phone) ||
              seenPhones.has(phoneKey)
            ) {
              skipped += 1
              return
            }
            seenPhones.add(phoneKey)
          } else {
            const nameKey = name.toLowerCase()
            if (get().hasFriendWithName(name) || seenNames.has(nameKey)) {
              skipped += 1
              return
            }
            seenNames.add(nameKey)
          }

          newFriends.push({
            id: uuid(),
            name,
            avatar: c.avatar || randomEmoji(),
            phone,
            email: c.email || '',
            createdAt: Date.now(),
          })
          added += 1
        })

        if (newFriends.length > 0) {
          set((state) => ({ friends: [...newFriends, ...state.friends] }))
        }

        return { added, skipped }
      },

      deleteFriend: (id) => {
        const friendTransactions = get().transactions.filter(
          (t) => t.friendId === id,
        )
        set((state) => ({
          friends: state.friends.filter((f) => f.id !== id),
          transactions: state.transactions.filter((t) => t.friendId !== id),
        }))
        const expenseStore = useExpenseStore.getState()
        const directlyLinkedExpenses = expenseStore.expenses
          .filter((e) => e.linkedFriendId === id)
        const directlyLinkedIds = new Set(directlyLinkedExpenses.map((e) => e.id))
        directlyLinkedExpenses.forEach((e) => expenseStore.deleteExpense(e.id))

        const sharedExpenseIds = new Set(
          friendTransactions
            .map((t) => t.expenseId)
            .filter((expenseId) => expenseId && !directlyLinkedIds.has(expenseId)),
        )
        for (const expenseId of sharedExpenseIds) {
          const remainingTransactions = get().transactions.filter(
            (t) => t.expenseId === expenseId,
          )
          if (remainingTransactions.length === 0) {
            expenseStore.deleteExpense(expenseId)
          } else {
            expenseStore.updateExpense(expenseId, {
              amount: remainingTransactions.reduce(
                (sum, transaction) => sum + Number(transaction.amount),
                0,
              ),
            })
          }
        }
      },

      addTransaction: (friendId, type, amount, note, date, options = {}) => {
        const friend = get().friends.find((f) => f.id === friendId)
        if (!friend) return null

        const numAmount = Number(amount)
        const moneyType = options.moneyType ?? defaultMoneyType(type)
        const category = PEOPLE_CATEGORY
        let expenseId = null

        if (TRACKED_MONEY_TYPES.includes(moneyType)) {
          const defaultNote =
            moneyType === 'gift'
              ? `Gift to ${friend.name}`
              : type === 'gave'
                ? `Gave to ${friend.name}`
                : moneyType === 'expense'
                  ? `${friend.name} paid my share`
                  : `Got from ${friend.name}`
          const expense = useExpenseStore.getState().addExpense({
            type: expenseTypeForMoneyType(moneyType),
            amount: numAmount,
            category,
            note: note || defaultNote,
            date,
            linkedFriendId: friendId,
            smsFingerprint: options.smsFingerprint || null,
            smsFingerprints: options.smsFingerprints,
            smsSources: options.smsSources,
          })
          expenseId = expense.id
        } else if (options.ledgerExpenseId) {
          expenseId = options.ledgerExpenseId
        }

        const transaction = {
          id: uuid(),
          friendId,
          type,
          amount: numAmount,
          note: note || '',
          date,
          expenseId,
          moneyType,
          category: TRACKED_MONEY_TYPES.includes(moneyType) ? category : null,
          createdAt: Date.now(),
        }

        set((state) => ({
          transactions: [transaction, ...state.transactions],
        }))

        return transaction
      },

      /** Remove People rows linked to a Money expense (called when deleting from Money). */
      purgeTransactionsForExpense: (expenseId) => {
        if (!expenseId) return
        set((state) => ({
          transactions: state.transactions.filter((t) => t.expenseId !== expenseId),
        }))
      },

      deleteTransaction: (id) => {
        const transaction = get().transactions.find((t) => t.id === id)
        if (!transaction) return

        const linkedExpenseId = transaction.expenseId

        set((state) => ({
          transactions: state.transactions.filter((t) => t.id !== id),
        }))

        if (linkedExpenseId) {
          const stillLinked = get().transactions.some(
            (t) => t.expenseId === linkedExpenseId,
          )
          if (!stillLinked) {
            useExpenseStore.getState().deleteExpense(linkedExpenseId)
          }
        }
      },

      updateTransaction: (id, { amount, note, date, moneyType }) => {
        const transaction = get().transactions.find((t) => t.id === id)
        if (!transaction) return null

        const friend = get().friends.find((f) => f.id === transaction.friendId)
        const numAmount = Number(amount)
        const expenseStore = useExpenseStore.getState()
        let expenseId = transaction.expenseId
        const expenseCategory = PEOPLE_CATEGORY
        const expenseNote =
          note ||
          (moneyType === 'gift'
            ? `Gift to ${friend?.name}`
            : transaction.type === 'gave'
              ? `Gave to ${friend?.name}`
              : moneyType === 'expense'
                ? `${friend?.name} paid my share`
                : `Got from ${friend?.name}`)

        if (TRACKED_MONEY_TYPES.includes(moneyType)) {
          const expenseType = expenseTypeForMoneyType(moneyType)
          if (expenseId) {
            expenseStore.updateExpense(expenseId, {
              type: expenseType,
              amount: numAmount,
              note: expenseNote,
              date,
              category: expenseCategory,
            })
          } else {
            const expense = expenseStore.addExpense({
              type: expenseType,
              amount: numAmount,
              category: expenseCategory,
              note: expenseNote,
              date,
              linkedFriendId: transaction.friendId,
            })
            expenseId = expense.id
          }
        } else if (expenseId) {
          expenseStore.deleteExpense(expenseId)
          expenseId = null
        }

        set((state) => ({
          transactions: state.transactions.map((t) =>
            t.id === id
              ? {
                  ...t,
                  amount: numAmount,
                  note: note || '',
                  date,
                  expenseId,
                  moneyType,
                  category: TRACKED_MONEY_TYPES.includes(moneyType)
                    ? expenseCategory
                    : null,
                }
              : t,
          ),
        }))

        return get().transactions.find((t) => t.id === id)
      },

      settleFriend: (friendId) => {
        const balance = get().getNetBalance(friendId)
        if (balance === 0) return null

        const friend = get().friends.find((f) => f.id === friendId)
        // Owes you → record repayment (got); you owe → record you paying them (gave)
        const type = balance > 0 ? 'got' : 'gave'
        const amount = Math.abs(balance)
        return get().addTransaction(
          friendId,
          type,
          amount,
          `Settlement with ${friend?.name}`,
          new Date().toISOString().slice(0, 10),
          { moneyType: type === 'gave' ? 'expense' : 'recovery' },
        )
      },

      getNetBalance: (friendId) =>
        getNetBalance(get().transactions, friendId),

      getAllBalances: () => {
        const { friends, transactions } = get()
        return friends.map((f) => ({
          friend: f,
          balance: getNetBalance(transactions, f.id),
        }))
      },

      getFriendTransactions: (friendId) =>
        get()
          .transactions.filter((t) => t.friendId === friendId)
          .sort((a, b) => b.createdAt - a.createdAt),

      renameCategoryInTransactions: (oldName, newName) => {
        if (oldName === newName) return
        set((state) => ({
          transactions: state.transactions.map((t) =>
            t.category === oldName && t.category !== PEOPLE_CATEGORY
              ? { ...t, category: newName }
              : t,
          ),
        }))
      },

      clearAll: () => set({ friends: [], transactions: [] }),

      importData: (friends, transactions) =>
        set({ friends, transactions: transactions.map(normalizePeopleTransaction) }),

      /**
       * Split bill with custom shares.
       * @param {{ friendId: string, amount: number }[]} splits — per-friend owed amounts
       */
      splitBill: ({ totalAmount, note, date, category, myShare, splits }) => {
        if (!splits?.length) return null

        const total = Number(totalAmount)
        const myAmount = Math.round(Number(myShare) * 100) / 100
        const normalized = splits.map((s) => ({
          friendId: s.friendId,
          amount: Math.round(Number(s.amount) * 100) / 100,
        }))
        const lentTotal = Math.round(
          normalized.reduce((sum, s) => sum + s.amount, 0) * 100,
        ) / 100

        if (
          myAmount < 0 ||
          normalized.some((s) => s.amount <= 0) ||
          Math.abs(myAmount + lentTotal - total) > 0.01
        ) {
          return null
        }

        const friends = normalized
          .map((s) => {
            const friend = get().friends.find((f) => f.id === s.friendId)
            return friend ? { friend, amount: s.amount } : null
          })
          .filter(Boolean)

        if (friends.length !== normalized.length) return null

        const headCount = friends.length + 1
        const expenseCategory = coerceCategoryName(category, 'Food')
        const expenseStore = useExpenseStore.getState()
        const baseNote = note?.trim() || ''

        expenseStore.addExpense({
          type: 'expense',
          amount: myAmount,
          category: expenseCategory,
          note:
            baseNote ||
            `My share — group split (${headCount} people, ${total} total)`,
          date,
        })

        let lentExpenseId = null
        if (lentTotal > 0) {
          const names = friends.map(({ friend }) => friend.name).join(', ')
          const lentExpense = expenseStore.addExpense({
            type: 'expense',
            amount: lentTotal,
            category: PEOPLE_CATEGORY,
            linkedPeople: true,
            note:
              baseNote
                ? `${baseNote} — lent (${friends.length} people: ${names})`
                : `Lent — group split (${friends.length} people: ${names})`,
            date,
          })
          lentExpenseId = lentExpense.id
        }

        friends.forEach(({ friend, amount }) => {
          get().addTransaction(
            friend.id,
            'gave',
            amount,
            baseNote || `Their share — group split`,
            date,
            { moneyType: 'none', ledgerExpenseId: lentExpenseId },
          )
        })

        return { myShare: myAmount, lentTotal, count: headCount, total }
      },
    }),
    {
      name: 'expin-friends',
      merge: (persistedState, currentState) => {
        const merged = { ...currentState, ...persistedState }
        return {
          ...merged,
          transactions: Array.isArray(merged.transactions)
            ? merged.transactions.map(normalizePeopleTransaction)
            : [],
        }
      },
    },
  ),
)
