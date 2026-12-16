import { format, parseISO, subDays } from 'date-fns'

export const CATEGORIES = [
  'Food',
  'Travel',
  'Bills',
  'Shopping',
  'People',
  'Other',
]

export const CATEGORY_ICONS = {
  Food: '🍔',
  Travel: '✈️',
  Bills: '📄',
  Shopping: '🛍️',
  People: '🤝',
  Other: '📦',
}

export function formatCurrency(amount, symbol = '₹') {
  const value = Number(amount) || 0
  return `${symbol}${value.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

export function formatDate(dateStr) {
  if (!dateStr) return ''
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy')
  } catch {
    return dateStr
  }
}

export function formatShortDate(dateStr) {
  if (!dateStr) return ''
  try {
    return format(parseISO(dateStr), 'dd MMM')
  } catch {
    return dateStr
  }
}

export function todayISO() {
  return format(new Date(), 'yyyy-MM-dd')
}

export function yesterdayISO() {
  return format(subDays(new Date(), 1), 'yyyy-MM-dd')
}

export function getInitials(name) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export function randomEmoji() {
  const emojis = ['😊', '🙂', '😎', '🤓', '🧑', '👤', '🦊', '🐻', '🌟', '💫']
  return emojis[Math.floor(Math.random() * emojis.length)]
}
