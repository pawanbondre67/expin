import { BankSms, isBankSmsAvailable } from '@/native/bankSms'
import { useExpenseStore } from '@/store/expenseStore'
import { useFriendStore } from '@/store/friendStore'

function personNameMatches(counterparty, friendName) {
  const counterpartyTokens = new Set(
    String(counterparty || '')
      .toLocaleLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
  )
  const friendTokens = String(friendName || '')
    .toLocaleLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

  return friendTokens.length > 0 && friendTokens.every((token) => counterpartyTokens.has(token))
}

function transactionFingerprints(expense) {
  return [
    ...(Array.isArray(expense.smsFingerprints) ? expense.smsFingerprints : []),
    expense.smsFingerprint,
  ].filter(Boolean)
}

function findExpenseForFingerprint(fingerprint) {
  if (!fingerprint) return null
  return useExpenseStore
    .getState()
    .expenses.find((expense) => transactionFingerprints(expense).includes(fingerprint)) || null
}

function validTransaction(transaction) {
  const amount = Number(transaction?.amount)
  return Boolean(
    transaction?.id &&
      ['expense', 'income'].includes(transaction.type) &&
      Number.isFinite(amount) &&
      amount > 0 &&
      transaction.date,
  )
}

export function getExpenseForSmsFingerprint(fingerprint) {
  return findExpenseForFingerprint(fingerprint)
}

export function attachBankSmsSource(fingerprint, duplicate) {
  const expense = findExpenseForFingerprint(fingerprint)
  if (!expense) return false

  const fingerprints = transactionFingerprints(expense)
  if (duplicate.id && !fingerprints.includes(duplicate.id)) fingerprints.push(duplicate.id)
  const sources = [...new Set([
    ...(Array.isArray(expense.smsSources) ? expense.smsSources : []),
    duplicate.source,
  ].filter(Boolean))]

  useExpenseStore.getState().updateExpense(expense.id, {
    smsFingerprints: fingerprints,
    smsSources: sources,
  })
  return true
}

export function importBankSmsTransaction(transaction) {
  if (!validTransaction(transaction)) return false

  const expenseStore = useExpenseStore.getState()
  if (findExpenseForFingerprint(transaction.id)) return true

  const amount = Number(transaction.amount)
  const friendStore = useFriendStore.getState()
  const matchedFriends = friendStore.friends.filter((friend) =>
    personNameMatches(transaction.merchant, friend.name),
  )
  const transactionMetadata = {
    source: 'bank-sms',
    smsFingerprint: transaction.id,
    smsFingerprints: [transaction.id],
    smsSources: transaction.source ? [transaction.source] : [],
  }

  if (transaction.type === 'expense' && matchedFriends.length === 1) {
    friendStore.addTransaction(
      matchedFriends[0].id,
      'gave',
      amount,
      `Bank SMS transfer to ${matchedFriends[0].name}`,
      transaction.date,
      { moneyType: 'expense', ...transactionMetadata },
    )
  } else {
    expenseStore.addExpense({
      type: transaction.type,
      amount,
      category: transaction.category || 'Other',
      note: transaction.merchant || `Bank SMS from ${transaction.sender || 'bank'}`,
      date: transaction.date,
      ...transactionMetadata,
    })
  }
  return true
}

export async function syncBankSmsTransactions() {
  if (!isBankSmsAvailable()) return { imported: 0 }

  const { transactions } = await BankSms.getInbox()
  const acknowledgedIds = []
  let imported = 0

  for (const transaction of transactions) {
    if (!validTransaction(transaction)) continue
    const alreadyPresent = Boolean(findExpenseForFingerprint(transaction.id))
    if (importBankSmsTransaction(transaction) && !alreadyPresent) imported += 1
    acknowledgedIds.push(transaction.id)
  }

  if (acknowledgedIds.length > 0) {
    await BankSms.acknowledgeItems({ ids: acknowledgedIds })
  }

  return { imported }
}
