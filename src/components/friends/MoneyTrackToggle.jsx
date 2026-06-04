import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/input'

/** @param {'gave' | 'got'} flow — controls which money-tracking options appear */
export function MoneyTrackToggle({ value, onChange, flow = 'gave' }) {
  if (flow === 'got') {
    return (
      <div>
        <Label>Track in Money as</Label>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          My share adds to your spending when they paid your part. Repayment is when they return a loan.
        </p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={value === 'expense' ? 'expense' : 'outline'}
            onClick={() => onChange('expense')}
          >
            My share
          </Button>
          <Button
            type="button"
            variant={value === 'recovery' ? 'income' : 'outline'}
            onClick={() => onChange('recovery')}
          >
            Repayment
          </Button>
          <Button
            type="button"
            variant={value === 'income' ? 'income' : 'outline'}
            onClick={() => onChange('income')}
          >
            Income
          </Button>
          <Button
            type="button"
            variant={value === 'none' ? 'default' : 'outline'}
            onClick={() => onChange('none')}
          >
            Skip
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Label>Track in Money as</Label>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
        Lend appears in Money and can be recovered. Gift is spent for good.
      </p>
      <div className="mt-1.5 grid grid-cols-3 gap-2">
        <Button
          type="button"
          variant={value === 'expense' ? 'expense' : 'outline'}
          onClick={() => onChange('expense')}
        >
          Lend
        </Button>
        <Button
          type="button"
          variant={value === 'gift' ? 'gift' : 'outline'}
          onClick={() => onChange('gift')}
        >
          Gift
        </Button>
        <Button
          type="button"
          variant={value === 'none' ? 'default' : 'outline'}
          onClick={() => onChange('none')}
        >
          Skip
        </Button>
      </div>
    </div>
  )
}
