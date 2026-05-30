import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/input'

export function MoneyTrackToggle({ value, onChange }) {
  return (
    <div>
      <Label>Track in Money as</Label>
      <div className="mt-1.5 grid grid-cols-3 gap-2">
        <Button
          type="button"
          variant={value === 'none' ? 'default' : 'outline'}
          onClick={() => onChange('none')}
        >
          Skip
        </Button>
        <Button
          type="button"
          variant={value === 'expense' ? 'expense' : 'outline'}
          onClick={() => onChange('expense')}
        >
          Expense
        </Button>
        <Button
          type="button"
          variant={value === 'income' ? 'income' : 'outline'}
          onClick={() => onChange('income')}
        >
          Income
        </Button>
      </div>
    </div>
  )
}
