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

/** Ensure category is a string (fixes bad state from event objects passed to setState). */
export function coerceCategoryName(value, fallback = PEOPLE_CATEGORY) {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed ? normalizeCategoryName(trimmed) : fallback
  }
  if (value && typeof value === 'object' && typeof value.target?.value === 'string') {
    const trimmed = value.target.value.trim()
    return trimmed ? normalizeCategoryName(trimmed) : fallback
  }
  return fallback
}

export function migrateExpenseCategories(expenses) {
  if (!Array.isArray(expenses)) return expenses
  let changed = false
  const next = expenses.map((e) => {
    const category = coerceCategoryName(e.category, PEOPLE_CATEGORY)
    if (e.category !== category) {
      changed = true
      return { ...e, category }
    }
    return e
  })
  return changed ? next : expenses
}

export function migrateFriendTransactionCategories(transactions) {
  if (!Array.isArray(transactions)) return transactions
  let changed = false
  const next = transactions.map((t) => {
    if (t.category == null) return t
    const category = coerceCategoryName(t.category, PEOPLE_CATEGORY)
    if (t.category !== category) {
      changed = true
      return { ...t, category }
    }
    return t
  })
  return changed ? next : transactions
}

export function mergeCategories(custom = []) {
  const names = new Set(DEFAULT_CATEGORIES.map((c) => c.name))
  const extra = custom.filter((c) => c.name && !names.has(c.name))
  return [...DEFAULT_CATEGORIES, ...extra]
}

export function getCategoryIcon(categories, name) {
  const normalized = coerceCategoryName(name, PEOPLE_CATEGORY)
  const found = categories.find((c) => c.name === normalized)
  return found?.emoji || '📦'
}

export function getCategoryNames(categories) {
  return categories.map((c) => c.name)
}
