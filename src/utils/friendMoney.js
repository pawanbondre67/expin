/** Money given as a gift — counts as expense, not owed back, excluded from recovery share. */
export function isGiftTransaction(transaction) {
  return transaction?.moneyType === 'gift'
}

export function filterRecoverableTransactions(transactions) {
  return transactions.filter((t) => !isGiftTransaction(t))
}

export function getFriendLedgerEntryStyle(transaction) {
  if (isGiftTransaction(transaction)) {
    return {
      sign: '−',
      className: 'text-amber-600 dark:text-amber-400',
      tag: 'Gift',
    }
  }
  if (transaction.type === 'got') {
    if (transaction.moneyType === 'expense') {
      return {
        sign: '−',
        className: 'text-expense',
        tag: 'My share',
      }
    }
    return {
      sign: '+',
      className: 'text-income',
      tag:
        transaction.moneyType === 'recovery'
          ? 'Repayment'
          : transaction.moneyType === 'income'
            ? 'Income'
            : null,
    }
  }
  return {
    sign: '−',
    className: 'text-expense',
    tag:
      transaction.moneyType === 'expense'
        ? 'Lend'
        : transaction.moneyType === 'none'
          ? null
          : 'Expense',
  }
}
