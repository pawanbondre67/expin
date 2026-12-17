import { useState } from 'react'
import toast from 'react-hot-toast'
import { Lock, Target } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, Select } from '@/components/ui/input'
import { useSettingsStore } from '@/store/settingsStore'
import { useExpenseStore } from '@/store/expenseStore'
import { useFriendStore } from '@/store/friendStore'
import { useRecurringStore } from '@/store/recurringStore'
import { hashPin, verifyPin } from '@/utils/pin'
import {
  buildBackupPayload,
  formatBackupCountsSummary,
  getBackupCounts,
  validateBackupPayload,
} from '@/utils/backup'
import { applyBackupPayload } from '@/utils/importBackup'
import { useConfirm } from '@/context/ConfirmContext'
import { GoogleDriveBackupCard } from '@/components/settings/GoogleDriveBackupCard'
import { CustomCategoriesCard } from '@/components/categories/CustomCategoriesCard'
import { BankSmsSettingsCard } from '@/components/settings/BankSmsSettingsCard'
import { SmsAiSettingsCard } from '@/components/settings/SmsAiSettingsCard'
import { AndroidAppCard } from '@/components/settings/AndroidAppCard'
import { APP_NAME, APP_VERSION, formatAppVersion } from '@/utils/appVersion'
import { BankSms, isBankSmsAvailable } from '@/native/bankSms'

export function Settings() {
  const confirm = useConfirm()
  const {
    currency,
    userName,
    monthlyBudget,
    pinEnabled,
    savingsGoalTarget,
    upiId,
    lastDriveBackupAt,
    setCurrency,
    setUserName,
    setUpiId,
    setMonthlyBudget,
    setPinHash,
    setPinEnabled,
    setSavingsGoalTarget,
  } = useSettingsStore()
  const expenses = useExpenseStore((s) => s.expenses)
  const friends = useFriendStore((s) => s.friends)
  const transactions = useFriendStore((s) => s.transactions)
  const clearExpenses = useExpenseStore((s) => s.clearAll)
  const clearFriends = useFriendStore((s) => s.clearAll)
  const clearRecurring = useRecurringStore((s) => s.clearAll)

  const [pin, setPin] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')

  const handleSetPin = async (e) => {
    e.preventDefault()
    if (pin.length !== 4) {
      toast.error('PIN must be 4 digits')
      return
    }
    if (pin !== pinConfirm) {
      toast.error('PINs do not match')
      return
    }
    const hashed = await hashPin(pin)
    setPinHash(hashed)
    setPinEnabled(true)
    useSettingsStore.setState({ isUnlocked: true })
    setPin('')
    setPinConfirm('')
    toast.success('PIN enabled')
  }

  const handleRemovePin = async () => {
    const current = prompt('Enter current PIN to disable')
    if (!current) return
    const ok = await verifyPin(current, useSettingsStore.getState().pinHash)
    if (!ok) {
      toast.error('Wrong PIN')
      return
    }
    setPinHash('')
    setPinEnabled(false)
    useSettingsStore.setState({ isUnlocked: true })
    toast.success('PIN disabled')
  }

  const handleExport = () => {
    const data = buildBackupPayload({
      expenses,
      friends,
      transactions,
      recurring: useRecurringStore.getState().items,
      settings: useSettingsStore.getState(),
    })
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `expin-backup-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Data exported')
  }

  const handleImport = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json'
    input.onchange = async (e) => {
      const file = e.target.files?.[0]
      if (!file) return
      try {
        const text = await file.text()
        const data = JSON.parse(text)
        if (!validateBackupPayload(data)) {
          toast.error('Invalid backup file')
          return
        }
        const ok = await confirm({
          title: "Replace this device's data?",
          message: `Import "${file.name}" (${formatBackupCountsSummary(
            getBackupCounts(data),
          )})? This replaces the data on this device. A PIN stored in the file replaces the current one; otherwise the current PIN is kept.`,
          confirmLabel: 'Import',
          cancelLabel: 'Cancel',
          destructive: true,
        })
        if (!ok) return
        if (!applyBackupPayload(data)) {
          toast.error('Invalid backup file')
          return
        }
        toast.success('Data imported')
      } catch {
        toast.error('Invalid backup file')
      }
    }
    input.click()
  }

  const handleClear = async () => {
    const driveWarning = lastDriveBackupAt
      ? ' Your Google Drive backup still has the previous data until you sync again. Do not tap Sync to Drive after clearing unless you want to wipe the cloud copy too.'
      : ''
    const smsWarning = isBankSmsAvailable() ? ' and pending bank alerts' : ''

    const ok = await confirm({
      title: 'Delete all data?',
      message: `Remove all expenses, people, recurring items${smsWarning} on this device? This cannot be undone.${driveWarning}`,
      confirmLabel: 'Delete all',
      cancelLabel: 'Cancel',
      destructive: true,
    })
    if (!ok) return

    if (isBankSmsAvailable()) {
      try {
        await BankSms.clearInbox()
      } catch {
        toast.error('Could not clear captured bank alerts')
        return
      }
    }

    clearExpenses()
    clearFriends()
    clearRecurring()
    toast.success('All data cleared')
  }

  return (
    <div className="space-y-4 pb-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
        </CardHeader>
        <div className="space-y-4">
          <div>
            <Label>Your name</Label>
            <Input value={userName} onChange={(e) => setUserName(e.target.value)} />
          </div>
          <div>
            <Label>UPI ID</Label>
            <Input
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@upi"
              autoCapitalize="none"
              autoCorrect="off"
            />
            <p className="mt-1 text-xs text-slate-500">
              Included in WhatsApp ledger share when someone owes you.
            </p>
          </div>
          <div>
            <Label>Currency</Label>
            <Select
              title="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="₹">₹ INR</option>
              <option value="$">$ USD</option>
              <option value="€">€ EUR</option>
            </Select>
          </div>
          <div>
            <Label>Monthly budget (0 = off)</Label>
            <Input
              type="number"
              inputMode="numeric"
              min="0"
              value={monthlyBudget || ''}
              onChange={(e) => setMonthlyBudget(Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <Label className="flex items-center gap-2">
              <Target className="h-4 w-4" /> Monthly savings goal
            </Label>
            <Input
              type="number"
              inputMode="numeric"
              min="0"
              value={savingsGoalTarget || ''}
              onChange={(e) => setSavingsGoalTarget(Number(e.target.value) || 0)}
              placeholder="e.g. 10000"
            />
          </div>
        </div>
      </Card>

      <BankSmsSettingsCard />
      <SmsAiSettingsCard />
      <AndroidAppCard />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4" /> PIN lock
          </CardTitle>
        </CardHeader>
        {pinEnabled ? (
          <Button variant="outline" className="w-full" onClick={handleRemovePin}>
            Disable PIN
          </Button>
        ) : (
          <form onSubmit={handleSetPin} className="space-y-3">
            <Input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="4-digit PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            />
            <Input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="Confirm PIN"
              value={pinConfirm}
              onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ''))}
            />
            <Button type="submit" className="w-full">
              Enable PIN
            </Button>
          </form>
        )}
      </Card>

      {/* <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Key className="h-4 w-4" /> Receipt scanner API
          </CardTitle>
        </CardHeader>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Optional Anthropic API key for auto-reading receipts. Stored only on this device.
        </p>
        <Input
          type="password"
          placeholder="sk-ant-…"
          value={receiptApiKey}
          onChange={(e) => setReceiptApiKey(e.target.value)}
        />
      </Card> */}

      <CustomCategoriesCard />
      <GoogleDriveBackupCard />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data (this device)</CardTitle>
        </CardHeader>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Export / import a JSON file on this phone or computer.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={handleExport}>
            Export
          </Button>
          <Button variant="outline" onClick={handleImport}>
            Import
          </Button>
          <Button variant="expense" className="col-span-2" onClick={handleClear}>
            Clear all data
          </Button>
        </div>
      </Card>

      <p className="pb-2 text-center text-xs text-slate-400 dark:text-slate-500">
        {APP_NAME} {formatAppVersion(APP_VERSION)}
      </p>
    </div>
  )
}
