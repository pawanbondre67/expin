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

/**
 * Common words models and bank alerts use for each built-in category. Used to
 * map a free-text category onto a category that actually exists in the app.
 */
export const CATEGORY_ALIASES = {
  Food: [
    'food',
    'food & dining',
    'food and dining',
    'dining',
    'restaurant',
    'restaurants',
    'cafe',
    'coffee',
    'groceries',
    'grocery',
    'swiggy',
    'zomato',
  ],
  Travel: [
    'travel',
    'transport',
    'transportation',
    'cab',
    'taxi',
    'uber',
    'ola',
    'fuel',
    'petrol',
    'flight',
    'train',
    'bus',
    'hotel',
    'toll',
    'parking',
  ],
  Bills: [
    'bills',
    'bill',
    'utilities',
    'utility',
    'recharge',
    'mobile',
    'rent',
    'electricity',
    'water',
    'internet',
    'broadband',
    'subscription',
    'subscriptions',
    'insurance',
    'emi',
    'loan',
  ],
  Shopping: [
    'shopping',
    'shop',
    'clothes',
    'clothing',
    'apparel',
    'electronics',
    'amazon',
    'flipkart',
    'myntra',
  ],
  Other: [
    'other',
    'misc',
    'miscellaneous',
    'transfer',
    'cash',
    'salary',
    'income',
    'refund',
    'none',
  ],
}

function slugify(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

/**
 * Map any category text onto a name that exists in `names`.
 * Matches case-insensitively, then through CATEGORY_ALIASES, then by slug, and
 * finally falls back to `fallback` (or the first available category).
 */
export function resolveCategoryName(value, names = [], fallback = 'Other') {
  const available = names.filter((name) => name && name !== PEOPLE_CATEGORY)
  const fallbackName = available.includes(fallback) ? fallback : available[0] || 'Other'
  const cleaned = coerceCategoryName(value, '')
  if (!cleaned) return fallbackName

  const lower = cleaned.toLowerCase()
  const exact = available.find((name) => name.toLowerCase() === lower)
  if (exact) return exact

  for (const [target, aliases] of Object.entries(CATEGORY_ALIASES)) {
    if (!aliases.includes(lower)) continue
    const match = available.find((name) => name.toLowerCase() === target.toLowerCase())
    if (match) return match
  }

  const slug = slugify(cleaned)
  const slugMatch = available.find((name) => slugify(name) === slug)
  if (slugMatch) return slugMatch

  const aliasMatch = Object.entries(CATEGORY_ALIASES).find(([, aliases]) =>
    aliases.some((alias) => slugify(alias) === slug),
  )
  if (aliasMatch) {
    const match = available.find(
      (name) => name.toLowerCase() === aliasMatch[0].toLowerCase(),
    )
    if (match) return match
  }

  return fallbackName
}

/** Sensible starting category for a new entry. */
export function defaultCategoryForType(type, names = []) {
  const preferred = type === 'income' ? 'Other' : 'Food'
  const available = names.filter((name) => name && name !== PEOPLE_CATEGORY)
  if (available.includes(preferred)) return preferred
  return available[0] || 'Other'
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
