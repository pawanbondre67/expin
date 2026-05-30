import { useMemo } from 'react'
import { useSettingsStore } from '@/store/settingsStore'
import {
  getCategoryIcon,
  getCategoryNames,
  mergeCategories,
} from '@/utils/categories'

export function useCategories() {
  const customCategories = useSettingsStore((s) => s.customCategories)

  const categories = useMemo(
    () => mergeCategories(customCategories),
    [customCategories],
  )

  const categoryNames = useMemo(
    () => getCategoryNames(categories),
    [categories],
  )

  const iconFor = (name) => getCategoryIcon(categories, name)

  return { categories, categoryNames, iconFor }
}
