import { useState } from 'react'
import { Plus, Pencil, Tag } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useSettingsStore } from '@/store/settingsStore'
import { AddCustomCategoryModal } from './AddCustomCategoryModal'
import { ManageCategoriesModal } from './ManageCategoriesModal'

export function CustomCategoriesCard() {
  const customCategories = useSettingsStore((s) => s.customCategories)
  const [addOpen, setAddOpen] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)
  const [editCategory, setEditCategory] = useState(null)

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Tag className="h-4 w-4" /> Categories
          </CardTitle>
          <div className="flex gap-1">
            <Button size="sm" variant="outline" onClick={() => setManageOpen(true)}>
              Manage
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </CardHeader>
        {customCategories.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Add your own categories with emoji, or use Manage from any category dropdown.
          </p>
        ) : (
          <ul className="space-y-2">
            {customCategories.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60"
              >
                <span className="text-slate-900 dark:text-white">
                  {c.emoji} {c.name}
                </span>
                <Button variant="ghost" size="sm" onClick={() => setEditCategory(c)}>
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <AddCustomCategoryModal open={addOpen} onClose={() => setAddOpen(false)} />
      <AddCustomCategoryModal
        open={Boolean(editCategory)}
        onClose={() => setEditCategory(null)}
        editCategory={editCategory}
      />
      <ManageCategoriesModal open={manageOpen} onClose={() => setManageOpen(false)} />
    </>
  )
}
