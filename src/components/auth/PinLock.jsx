import { useState } from 'react'
import { Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { useSettingsStore } from '@/store/settingsStore'
import { verifyPin } from '@/utils/pin'

export function PinLock() {
  const pinHash = useSettingsStore((s) => s.pinHash)
  const pinEnabled = useSettingsStore((s) => s.pinEnabled)
  const isUnlocked = useSettingsStore((s) => s.isUnlocked)
  const setUnlocked = useSettingsStore((s) => s.setUnlocked)
  const [digits, setDigits] = useState('')

  if (!pinEnabled || !pinHash || isUnlocked) return null

  const append = (d) => {
    if (digits.length >= 4) return
    const next = digits + d
    setDigits(next)
    if (next.length === 4) check(next)
  }

  const check = async (pin) => {
    const ok = await verifyPin(pin, pinHash)
    if (ok) {
      setUnlocked(true)
      setDigits('')
    } else {
      toast.error('Wrong PIN')
      setDigits('')
    }
  }

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-sidebar px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-white">
      <div className="flex flex-1 flex-col items-center justify-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent">
          <Lock className="h-8 w-8" />
        </div>
        <h1 className="font-display text-2xl font-bold">Enter PIN</h1>
        <p className="mt-2 text-sm text-slate-400">Unlock Expin</p>
        <div className="mt-8 flex gap-3">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-3 w-3 rounded-full ${
                digits.length > i ? 'bg-white' : 'bg-white/25'
              }`}
            />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 pb-8">
        {keys.map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <Button
              key={k}
              type="button"
              variant="ghost"
              className="h-14 text-xl text-white hover:bg-white/10"
              onClick={() =>
                k === '⌫' ? setDigits((d) => d.slice(0, -1)) : append(k)
              }
            >
              {k}
            </Button>
          ),
        )}
      </div>
    </div>
  )
}
