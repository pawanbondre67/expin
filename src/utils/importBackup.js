import { useExpenseStore } from '@/store/expenseStore'
import { useFriendStore } from '@/store/friendStore'
import { useRecurringStore } from '@/store/recurringStore'
import { useSettingsStore } from '@/store/settingsStore'
import { validateBackupPayload } from '@/utils/backup'
import { migrateExpenseCategories } from '@/utils/categories'

/** Apply a validated backup JSON object to all stores. */
export function applyBackupPayload(data) {
  if (!validateBackupPayload(data)) return false

  if (data.expenses) {
    useExpenseStore.getState().importExpenses(migrateExpenseCategories(data.expenses))
  }
  if (data.friends && data.transactions) {
    useFriendStore.getState().importData(data.friends, data.transactions)
  }
  if (data.recurring) {
    useRecurringStore.setState({ items: data.recurring })
  }

  if (data.settings) {
    const s = data.settings
    const {
      setCurrency,
      setUserName,
      setUpiId,
      setMonthlyBudget,
      setTheme,
      setPinHash,
      setSavingsGoalTarget,
      setReceiptApiKey,
    } = useSettingsStore.getState()

    if (s.currency) setCurrency(s.currency)
    if (s.userName) setUserName(s.userName)
    if (s.upiId != null) setUpiId(s.upiId)
    if (s.monthlyBudget != null) setMonthlyBudget(s.monthlyBudget)
    if (s.theme) setTheme(s.theme)
    if (s.savingsGoalTarget != null) setSavingsGoalTarget(s.savingsGoalTarget)
    if (s.receiptApiKey != null) setReceiptApiKey(s.receiptApiKey)
    if (s.pinHash != null) setPinHash(s.pinHash)

    useSettingsStore.setState({
      customCategories: s.customCategories ?? [],
      budgetAlertDismissedMonth: s.budgetAlertDismissedMonth ?? '',
      pinEnabled: Boolean(s.pinHash),
    })
  }

  return true
}
