import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import { getNetBalance } from '@/utils/calculations'
import { useExpenseStore } from './expenseStore'
import { randomEmoji } from '@/utils/formatters'
import { normalizePhone } from '@/utils/contacts'
import { coerceCategoryName, PEOPLE_CATEGORY } from '@/utils/categories'

const TRACKED_MONEY_TYPES = ['expense', 'income', 'recovery', 'gift']

function expenseTypeForMoneyType(moneyType) {
  if (moneyType === 'recovery') return 'recovery'
  if (moneyType === 'gift') return 'expense'
  return moneyType
}

function defaultMoneyType(type) {
  if (type === 'gave') return 'expense'
  if (type === 'got') return 'recovery'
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
        set((state) => ({
          friends: state.friends.filter((f) => f.id !== id),
          transactions: state.transactions.filter((t) => t.friendId !== id),
        }))
        const expenseStore = useExpenseStore.getState()
        expenseStore.expenses
          .filter((e) => e.linkedFriendId === id)
          .forEach((e) => expenseStore.deleteExpense(e.id))
      },

      addTransaction: (friendId, type, amount, note, date, options = {}) => {
        const friend = get().friends.find((f) => f.id === friendId)
        if (!friend) return null

        const numAmount = Number(amount)
        const moneyType = options.moneyType ?? defaultMoneyType(type)
        const category = coerceCategoryName(options.category, PEOPLE_CATEGORY)
        let expenseId = null

        if (TRACKED_MONEY_TYPES.includes(moneyType)) {
          const defaultNote =
            moneyType === 'gift'
              ? `Gift to ${friend.name}`
              : type === 'gave'
                ? `Gave to ${friend.name}`
                : `Got from ${friend.name}`
          const expense = useExpenseStore.getState().addExpense({
            type: expenseTypeForMoneyType(moneyType),
            amount: numAmount,
            category,
            note: note || defaultNote,
            date,
            linkedFriendId: friendId,
          })
          expenseId = expense.id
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

      deleteTransaction: (id) => {
        const transaction = get().transactions.find((t) => t.id === id)
        if (!transaction) return

        if (transaction.expenseId) {
          useExpenseStore.getState().deleteExpense(transaction.expenseId)
        }

        set((state) => ({
          transactions: state.transactions.filter((t) => t.id !== id),
        }))
      },

      updateTransaction: (id, { amount, note, date, moneyType, category }) => {
        const transaction = get().transactions.find((t) => t.id === id)
        if (!transaction) return null

        const friend = get().friends.find((f) => f.id === transaction.friendId)
        const numAmount = Number(amount)
        const expenseStore = useExpenseStore.getState()
        let expenseId = transaction.expenseId
        const expenseCategory = coerceCategoryName(
          category ?? transaction.category,
          PEOPLE_CATEGORY,
        )
        const expenseNote =
          note ||
          (moneyType === 'gift'
            ? `Gift to ${friend?.name}`
            : transaction.type === 'gave'
              ? `Gave to ${friend?.name}`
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
            t.category === oldName ? { ...t, category: newName } : t,
          ),
        }))
      },

      clearAll: () => set({ friends: [], transactions: [] }),

      importData: (friends, transactions) => set({ friends, transactions }),

      /** Split a bill: you paid total; each friend owes an equal share */
      splitBill: ({ totalAmount, friendIds, note, date }) => {
        const friends = get().friends.filter((f) => friendIds.includes(f.id))
        if (!friends.length) return null

        const total = Number(totalAmount)
        const share = Math.round((total / (friends.length + 1)) * 100) / 100
        const expenseStore = useExpenseStore.getState()

        expenseStore.addExpense({
          type: 'expense',
          amount: total,
          category: PEOPLE_CATEGORY,
          note: note || `Group split (${friends.length + 1} people)`,
          date,
        })

        friends.forEach((friend) => {
          get().addTransaction(
            friend.id,
            'gave',
            share,
            note || `Their share — group split`,
            date,
          )
        })

        return { share, count: friends.length + 1 }
      },
    }),
    { name: 'expin-friends' },
  ),
)
