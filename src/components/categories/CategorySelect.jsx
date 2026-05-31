import { useState } from 'react'
import { Select } from '@/components/ui/input'
import { AddCustomCategoryModal } from '@/components/categories/AddCustomCategoryModal'
import { ManageCategoriesModal } from '@/components/categories/ManageCategoriesModal'
import { useCategories } from '@/hooks/useCategories'

const ADD_CATEGORY_VALUE = '__add_category__'
const MANAGE_CATEGORIES_VALUE = '__manage_categories__'

export function CategorySelect({
  value,
  onChange,
  allowAll = false,
  disabled,
  className,
  title = 'Category',
  placeholder,
}) {
  const { categoryNames } = useCategories()
  const [addOpen, setAddOpen] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)

  const handleChange = (e) => {
    if (e.target.value === ADD_CATEGORY_VALUE) {
      setAddOpen(true)
      return
    }
    if (e.target.value === MANAGE_CATEGORIES_VALUE) {
      setManageOpen(true)
      return
    }
    onChange(e)
  }

  const handleAdded = (name) => {
    onChange({ target: { value: name } })
  }

  return (
    <>
      <Select
        title={title}
        value={value}
        onChange={handleChange}
        disabled={disabled}
        className={className}
        placeholder={placeholder}
      >
        {allowAll && <option value="all">All categories</option>}
        {categoryNames.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
        <option value={ADD_CATEGORY_VALUE}>+ Add category</option>
        <option value={MANAGE_CATEGORIES_VALUE}>Manage categories…</option>
      </Select>
      <AddCustomCategoryModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdded={handleAdded}
      />
      <ManageCategoriesModal open={manageOpen} onClose={() => setManageOpen(false)} />
    </>
  )
}
