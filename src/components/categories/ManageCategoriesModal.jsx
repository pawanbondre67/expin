import { useState } from 'react'
import { Pencil, Tag } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useSettingsStore } from '@/store/settingsStore'
import { AddCustomCategoryModal } from '@/components/categories/AddCustomCategoryModal'

export function ManageCategoriesModal({ open, onClose }) {
  const customCategories = useSettingsStore((s) => s.customCategories)
  const removeCustomCategory = useSettingsStore((s) => s.removeCustomCategory)
  const [editCategory, setEditCategory] = useState(null)
  const [addOpen, setAddOpen] = useState(false)

  const handleClose = () => {
    setEditCategory(null)
    onClose()
  }

  return (
    <>
      <Dialog open={open} onClose={handleClose} title="Manage categories">
        <div className="space-y-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Built-in categories (Food, Travel, etc.) cannot be edited. Custom categories
            can be renamed — existing transactions update automatically.
          </p>

          {customCategories.length === 0 ? (
            <p className="rounded-xl bg-slate-50 py-6 text-center text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              No custom categories yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {customCategories.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <span className="min-w-0 truncate font-medium text-slate-900 dark:text-white">
                    {c.emoji} {c.name}
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditCategory(c)}
                    >
                      <Pencil className="h-4 w-4" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeCustomCategory(c.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <Button
            type="button"
            className="w-full"
            variant="outline"
            onClick={() => setAddOpen(true)}
          >
            <Tag className="h-4 w-4" /> Add category
          </Button>
        </div>
      </Dialog>

      <AddCustomCategoryModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
      />

      <AddCustomCategoryModal
        open={Boolean(editCategory)}
        onClose={() => setEditCategory(null)}
        editCategory={editCategory}
      />
    </>
  )
}
