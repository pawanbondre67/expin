import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { useSettingsStore } from '@/store/settingsStore'

export function AddCustomCategoryModal({ open, onClose }) {
  const addCustomCategory = useSettingsStore((s) => s.addCustomCategory)
  const customCategories = useSettingsStore((s) => s.customCategories)
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🏷️')

  useEffect(() => {
    if (!open) return
    setName('')
    setEmoji('🏷️')
  }, [open])

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a category name')
      return
    }
    const exists = customCategories.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase(),
    )
    if (exists) {
      toast.error('Category already exists')
      return
    }
    addCustomCategory(trimmed, emoji)
    toast.success('Category added')
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title="Add custom category">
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
          Save category
        </Button>
      </form>
    </Dialog>
  )
}
