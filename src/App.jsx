import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import toast from 'react-hot-toast'
import { Layout } from '@/components/layout/Layout'
import { PinLock } from '@/components/auth/PinLock'
import { Dashboard } from '@/pages/Dashboard'
import { Expenses } from '@/pages/Expenses'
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
import { ConfirmProvider } from '@/context/ConfirmContext'
import { BankSms, isBankSmsAvailable } from '@/native/bankSms'
import { syncBankSmsTransactions } from '@/utils/bankSmsImport'
import { AndroidAppPrompt } from '@/components/pwa/AndroidAppPrompt'
import { Capacitor } from '@capacitor/core'

let firstLaunchPermissionPromise

function requestSmsPermissionOnFirstLaunch() {
  if (!firstLaunchPermissionPromise) {
    firstLaunchPermissionPromise = BankSms.getStatus().then(async (status) => {
      if (status.smsGranted || status.launchPermissionAsked) {
        return { status, prompted: false }
      }
      const result = await BankSms.requestAccess({ firstLaunch: true })
      return { status: result, prompted: true }
    })
  }
  return firstLaunchPermissionPromise
}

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

    if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister())),
        )
        .catch(() => toast.error('Could not disable the previous offline app cache'))
    }

    if (isBankSmsAvailable()) {
      requestSmsPermissionOnFirstLaunch()
        .then(async ({ status, prompted }) => {
          if (prompted && status.smsGranted && !status.enabled) {
            await BankSms.setEnabled({ enabled: true })
          } else if (prompted && !status.smsGranted) {
            toast.error('SMS access was not granted. You can enable it in Settings.')
          }
        })
        .catch(() => toast.error('Could not request bank SMS access'))

      let errorReported = false
      const syncBankSms = () => {
        syncBankSmsTransactions()
          .then(({ imported }) => {
            if (imported > 0) {
              toast.success(`Imported ${imported} bank transaction${imported === 1 ? '' : 's'}`)
            }
          })
          .catch(() => {
            if (!errorReported) {
              toast.error('Could not sync captured bank transactions')
              errorReported = true
            }
          })
      }

      syncBankSms()
      const intervalId = window.setInterval(syncBankSms, 12000)
      return () => window.clearInterval(intervalId)
    }
  }, [])

  return null
}

export default function App() {
  return (
    <ConfirmProvider>
      <BrowserRouter>
        <AppBootstrap />
        <AndroidAppPrompt />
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
            <Route path="expenses" element={<Expenses />} />
            <Route path="friends" element={<Friends />} />
            <Route path="friends/:id" element={<FriendDetail />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfirmProvider>
  )
}
