export const DEFAULT_CATEGORIES = [
  { id: 'food', name: 'Food', emoji: '🍔' },
  { id: 'travel', name: 'Travel', emoji: '✈️' },
  { id: 'bills', name: 'Bills', emoji: '📄' },
  { id: 'shopping', name: 'Shopping', emoji: '🛍️' },
  { id: 'friend', name: 'Friend', emoji: '🤝' },
  { id: 'other', name: 'Other', emoji: '📦' },
]

export function mergeCategories(custom = []) {
  const names = new Set(DEFAULT_CATEGORIES.map((c) => c.name))
  const extra = custom.filter((c) => c.name && !names.has(c.name))
  return [...DEFAULT_CATEGORIES, ...extra]
}

export function getCategoryIcon(categories, name) {
  const found = categories.find((c) => c.name === name)
  return found?.emoji || '📦'
}

export function getCategoryNames(categories) {
  return categories.map((c) => c.name)
}
