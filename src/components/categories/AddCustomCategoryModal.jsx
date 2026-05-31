import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { useSettingsStore } from '@/store/settingsStore'
import { renameCategoryAcrossApp } from '@/utils/categoryRename'
import { DEFAULT_CATEGORIES } from '@/utils/categories'

export function AddCustomCategoryModal({ open, onClose, onAdded, editCategory = null }) {
  const addCustomCategory = useSettingsStore((s) => s.addCustomCategory)
  const updateCustomCategory = useSettingsStore((s) => s.updateCustomCategory)
  const customCategories = useSettingsStore((s) => s.customCategories)
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🏷️')
  const isEdit = Boolean(editCategory)

  useEffect(() => {
    if (!open) return
    if (editCategory) {
      setName(editCategory.name)
      setEmoji(editCategory.emoji || '🏷️')
    } else {
      setName('')
      setEmoji('🏷️')
    }
  }, [open, editCategory])

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a category name')
      return
    }

    const defaultNames = DEFAULT_CATEGORIES.map((c) => c.name.toLowerCase())
    if (defaultNames.includes(trimmed.toLowerCase())) {
      toast.error('That name is reserved for a built-in category')
      return
    }

    const duplicate = customCategories.some(
      (c) =>
        c.name.toLowerCase() === trimmed.toLowerCase() &&
        c.id !== editCategory?.id,
    )
    if (duplicate) {
      toast.error('Category already exists')
      return
    }

    if (isEdit) {
      if (editCategory.name !== trimmed) {
        renameCategoryAcrossApp(editCategory.name, trimmed)
      }
      updateCustomCategory(editCategory.id, { name: trimmed, emoji })
      toast.success('Category updated')
      onAdded?.(trimmed)
    } else {
      addCustomCategory(trimmed, emoji)
      toast.success('Category added')
      onAdded?.(trimmed)
    }
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit category' : 'Add custom category'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Name</Label>
          <Input
            placeholder="e.g. Gym, Pets"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>
        <div>
          <Label>Emoji</Label>
          <Input
            className="w-20 text-center text-xl"
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            maxLength={2}
          />
        </div>
        <Button type="submit" className="w-full touch-target" size="lg">
          {isEdit ? 'Save changes' : 'Save category'}
        </Button>
      </form>
    </Dialog>
  )
}
