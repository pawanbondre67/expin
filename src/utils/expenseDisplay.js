/** How to show amount sign/color in transaction lists. */
export function getExpenseAmountStyle(type) {
  if (type === 'income') {
    return { sign: '+', className: 'text-income' }
  }
  if (type === 'recovery') {
    return { sign: '+', className: 'text-income', label: 'Recovery' }
  }
  return { sign: '-', className: 'text-expense' }
}
