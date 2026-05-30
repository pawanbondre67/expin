import { useRef, useState } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { useSettingsStore } from '@/store/settingsStore'
import { extractReceiptFromImage } from '@/utils/receipt'
import { todayISO } from '@/utils/formatters'

export function ReceiptScannerModal({ open, onClose, onExtracted }) {
  const apiKey = useSettingsStore((s) => s.receiptApiKey)
  const inputRef = useRef(null)
  const [loading, setLoading] = useState(false)
  const [manual, setManual] = useState(false)
  const [amount, setAmount] = useState('')
  const [merchant, setMerchant] = useState('')

  const handleFile = async (file) => {
    if (!file) return

    if (!apiKey?.trim()) {
      setManual(true)
      toast('Add Anthropic API key in Settings for auto-scan', { icon: '📷' })
      return
    }

    setLoading(true)
    try {
      const data = await extractReceiptFromImage(file, apiKey)
      onExtracted({
        amount: data.amount,
        note: data.merchant || 'Receipt',
        category: data.category || 'Other',
        date: data.date || todayISO(),
        type: 'expense',
      })
      toast.success('Receipt scanned')
      onClose()
    } catch (err) {
      toast.error(err.message || 'Scan failed')
      setManual(true)
    } finally {
      setLoading(false)
    }
  }

  const submitManual = (e) => {
    e.preventDefault()
    if (!amount) {
      toast.error('Enter amount')
      return
    }
    onExtracted({
      amount: Number(amount),
      note: merchant || 'Receipt',
      category: 'Other',
      date: todayISO(),
      type: 'expense',
    })
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title="Scan receipt">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {!manual ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 py-12 dark:border-slate-700"
          >
            {loading ? (
              <Loader2 className="h-10 w-10 animate-spin text-accent" />
            ) : (
              <Camera className="h-10 w-10 text-accent" />
            )}
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {loading ? 'Reading receipt…' : 'Take photo or upload'}
            </span>
          </button>
          <Button variant="ghost" className="w-full" onClick={() => setManual(true)}>
            Enter manually
          </Button>
        </div>
      ) : (
        <form onSubmit={submitManual} className="space-y-4">
          <div>
            <Label>Amount</Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <Label>Merchant / note</Label>
            <Input
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder="Cafe, store…"
            />
          </div>
          <Button type="submit" className="w-full" size="lg">
            Use values
          </Button>
        </form>
      )}
    </Dialog>
  )
}
