export const PEOPLE_CATEGORY = 'People'

export const DEFAULT_CATEGORIES = [
  { id: 'food', name: 'Food', emoji: '🍔' },
  { id: 'travel', name: 'Travel', emoji: '✈️' },
  { id: 'bills', name: 'Bills', emoji: '📄' },
  { id: 'shopping', name: 'Shopping', emoji: '🛍️' },
  { id: 'people', name: PEOPLE_CATEGORY, emoji: '🤝' },
  { id: 'other', name: 'Other', emoji: '📦' },
]

/** Legacy "Friend" category → People */
export function normalizeCategoryName(name) {
  return name === 'Friend' ? PEOPLE_CATEGORY : name
}

export function migrateExpenseCategories(expenses) {
  if (!Array.isArray(expenses)) return expenses
  let changed = false
  const next = expenses.map((e) => {
    if (e.category === 'Friend') {
      changed = true
      return { ...e, category: PEOPLE_CATEGORY }
    }
    return e
  })
  return changed ? next : expenses
}

export function mergeCategories(custom = []) {
  const names = new Set(DEFAULT_CATEGORIES.map((c) => c.name))
  const extra = custom.filter((c) => c.name && !names.has(c.name))
  return [...DEFAULT_CATEGORIES, ...extra]
}

export function getCategoryIcon(categories, name) {
  const normalized = normalizeCategoryName(name)
  const found = categories.find((c) => c.name === normalized)
  return found?.emoji || '📦'
}

export function getCategoryNames(categories) {
  return categories.map((c) => c.name)
}
