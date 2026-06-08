import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import toast from 'react-hot-toast'
import { Layout } from '@/components/layout/Layout'
import { PinLock } from '@/components/auth/PinLock'
import { Dashboard } from '@/pages/Dashboard'
import { Expenses } from '@/pages/Expenses'
import { Report } from '@/pages/Report'
import { Friends } from '@/pages/Friends'
import { FriendDetail } from '@/pages/FriendDetail'
import { Settings } from '@/pages/Settings'
import { useTheme } from '@/hooks/useTheme'
import { useSettingsStore } from '@/store/settingsStore'
import { useRecurringStore } from '@/store/recurringStore'
import { useExpenseStore } from '@/store/expenseStore'
import {
  migrateExpenseCategories,
  migrateFriendTransactionCategories,
} from '@/utils/categories'
import { useFriendStore } from '@/store/friendStore'
import { APP_VERSION } from '@/utils/appVersion'
import { PwaInstallProvider } from '@/context/PwaInstallContext'
import { ConfirmProvider } from '@/context/ConfirmContext'
import { AddTransactionProvider } from '@/context/AddTransactionContext'
import { PwaPrompts } from '@/components/pwa/PwaPrompts'

function AppBootstrap() {
  useTheme()

  useEffect(() => {
    const { pinEnabled, pinHash } = useSettingsStore.getState()
    if (pinEnabled && pinHash) {
      useSettingsStore.setState({ isUnlocked: false })
    }

    const created = useRecurringStore.getState().processDueItems()
    if (created > 0) {
      toast.success(`Added ${created} recurring transaction(s)`)
    }

    const expenses = useExpenseStore.getState().expenses
    const migratedExpenses = migrateExpenseCategories(expenses)
    if (migratedExpenses !== expenses) {
      useExpenseStore.getState().importExpenses(migratedExpenses)
    }

    const transactions = useFriendStore.getState().transactions
    const migratedTransactions = migrateFriendTransactionCategories(transactions)
    if (migratedTransactions !== transactions) {
      useFriendStore.setState({ transactions: migratedTransactions })
    }

    const { lastSeenAppVersion, setLastSeenAppVersion } = useSettingsStore.getState()
    if (lastSeenAppVersion && lastSeenAppVersion !== APP_VERSION) {
      toast.success(`Updated to v${APP_VERSION}`)
    }
    if (lastSeenAppVersion !== APP_VERSION) {
      setLastSeenAppVersion(APP_VERSION)
    }
  }, [])

  return null
}

export default function App() {
  return (
    <PwaInstallProvider>
      <ConfirmProvider>
        <BrowserRouter>
          <AddTransactionProvider>
            <AppBootstrap />
            <PwaPrompts />
            <PinLock />
            <Toaster
              position="top-center"
              toastOptions={{
                duration: 2500,
                className: 'dark:!bg-slate-800 dark:!text-white',
              }}
            />
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="report" element={<Report />} />
                <Route path="expenses" element={<Expenses />} />
                <Route path="friends" element={<Friends />} />
                <Route path="friends/:id" element={<FriendDetail />} />
                <Route path="settings" element={<Settings />} />
              </Route>
            </Routes>
          </AddTransactionProvider>
        </BrowserRouter>
      </ConfirmProvider>
    </PwaInstallProvider>
  )
}
