import { useExpenseStore } from '@/store/expenseStore'
import { useFriendStore } from '@/store/friendStore'

/** Rename a category everywhere it appears in expenses and people ledger. */
export function renameCategoryAcrossApp(oldName, newName) {
  if (!oldName || !newName || oldName === newName) return

  const expenseStore = useExpenseStore.getState()
  expenseStore.expenses.forEach((e) => {
    if (e.category === oldName) {
      expenseStore.updateExpense(e.id, { category: newName })
    }
  })

  useFriendStore.getState().renameCategoryInTransactions(oldName, newName)
}
