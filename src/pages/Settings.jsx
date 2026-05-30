import { useState } from 'react'
import toast from 'react-hot-toast'
import { Moon, Sun, Lock, Target, Tag, Key } from 'lucide-react'
import { InstallAppCard } from '@/components/pwa/InstallAppCard'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, Select } from '@/components/ui/input'
import { useSettingsStore } from '@/store/settingsStore'
import { useExpenseStore } from '@/store/expenseStore'
import { useFriendStore } from '@/store/friendStore'
import { useRecurringStore } from '@/store/recurringStore'
import { hashPin, verifyPin } from '@/utils/pin'

export function Settings() {
  const {
    currency,
    userName,
    monthlyBudget,
    theme,
    pinEnabled,
    customCategories,
    savingsGoalTarget,
    receiptApiKey,
    setCurrency,
    setUserName,
    setMonthlyBudget,
    setTheme,
    setPinHash,
    setPinEnabled,
    setSavingsGoalTarget,
    setReceiptApiKey,
    addCustomCategory,
    removeCustomCategory,
  } = useSettingsStore()

  const expenses = useExpenseStore((s) => s.expenses)
  const friends = useFriendStore((s) => s.friends)
  const transactions = useFriendStore((s) => s.transactions)
  const clearExpenses = useExpenseStore((s) => s.clearAll)
  const clearFriends = useFriendStore((s) => s.clearAll)
  const clearRecurring = useRecurringStore((s) => s.clearAll)

  const [pin, setPin] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [catName, setCatName] = useState('')
  const [catEmoji, setCatEmoji] = useState('🏷️')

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
    const { isUnlocked, ...settings } = useSettingsStore.getState()
    const data = {
      expenses,
      friends,
      transactions,
      recurring: useRecurringStore.getState().items,
      settings,
      exportedAt: new Date().toISOString(),
    }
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
        if (data.expenses) useExpenseStore.getState().importExpenses(data.expenses)
        if (data.friends && data.transactions) {
          useFriendStore.getState().importData(data.friends, data.transactions)
        }
        if (data.recurring) {
          useRecurringStore.setState({ items: data.recurring })
        }
        if (data.settings) {
          const s = data.settings
          if (s.currency) setCurrency(s.currency)
          if (s.userName) setUserName(s.userName)
          if (s.monthlyBudget != null) setMonthlyBudget(s.monthlyBudget)
          if (s.theme) setTheme(s.theme)
          if (s.savingsGoalTarget != null) setSavingsGoalTarget(s.savingsGoalTarget)
          if (s.receiptApiKey) setReceiptApiKey(s.receiptApiKey)
          if (s.pinHash) setPinHash(s.pinHash)
        }
        toast.success('Data imported')
      } catch {
        toast.error('Invalid backup file')
      }
    }
    input.click()
  }

  const handleClear = () => {
    if (!window.confirm('Delete all data? This cannot be undone.')) return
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
            <Label>Currency</Label>
            <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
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

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            Appearance
          </CardTitle>
        </CardHeader>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={theme === 'light' ? 'default' : 'outline'}
            onClick={() => setTheme('light')}
          >
            Light
          </Button>
          <Button
            variant={theme === 'dark' ? 'default' : 'outline'}
            onClick={() => setTheme('dark')}
          >
            Dark
          </Button>
        </div>
      </Card>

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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Tag className="h-4 w-4" /> Custom categories
          </CardTitle>
        </CardHeader>
        <form
          className="mb-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            addCustomCategory(catName, catEmoji)
            setCatName('')
            toast.success('Category added')
          }}
        >
          <Input
            className="flex-1"
            placeholder="Name"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
          />
          <Input
            className="w-14 text-center"
            value={catEmoji}
            onChange={(e) => setCatEmoji(e.target.value)}
            maxLength={2}
          />
          <Button type="submit" size="sm">
            Add
          </Button>
        </form>
        {customCategories.length === 0 ? (
          <p className="text-sm text-slate-500">Add your own categories with emoji</p>
        ) : (
          <ul className="space-y-2">
            {customCategories.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800"
              >
                <span>
                  {c.emoji} {c.name}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeCustomCategory(c.id)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <InstallAppCard />

      <Card>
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
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data</CardTitle>
        </CardHeader>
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
    </div>
  )
}
