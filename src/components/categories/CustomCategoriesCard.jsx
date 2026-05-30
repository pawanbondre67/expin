import { useState } from 'react'
import { Plus, Tag } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useSettingsStore } from '@/store/settingsStore'
import { AddCustomCategoryModal } from './AddCustomCategoryModal'

export function CustomCategoriesCard() {
  const customCategories = useSettingsStore((s) => s.customCategories)
  const removeCustomCategory = useSettingsStore((s) => s.removeCustomCategory)
  const [open, setOpen] = useState(false)

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Tag className="h-4 w-4" /> Custom categories
          </CardTitle>
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add
          </Button>
        </CardHeader>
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

      <AddCustomCategoryModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}
