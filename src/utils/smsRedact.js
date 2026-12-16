/**
 * Privacy helpers for optional AI analysis of bank alerts.
 *
 * Everything here is pure so it can be unit-tested and reused by the
 * Settings preview. Raw SMS text must pass through `redactSmsForAi` before
 * it ever leaves the device.
 */

import { resolveCategoryName } from './categories.js'

export const SMS_AI_CATEGORIES = ['Food', 'Travel', 'Bills', 'Shopping', 'Other']

export const MAX_AI_TEXT_LENGTH = 400

const OTP_RE =
  /\b(?:otp|one[-\s]?time password|verification code|do not share (?:this|the) (?:code|otp))\b/i

const FINANCIAL_RE =
  /(?:₹|\brs\.?\b|\binr\b|\bdebited\b|\bcredited\b|\bspent\b|\bpaid\b|\breceived\b|\btransferred\b|\bwithdrawn\b|\bdeposited\b|\brefund\b|\bupi\b|\bimps\b|\bneft\b)/i

function collapse(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Remove or mask everything that is not needed to classify a transaction:
 * OTPs, account/card digits, long reference numbers, balances, phone numbers.
 * Amounts and merchant names are deliberately preserved.
 */
export function redactSmsForAi(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return ''

  let text = collapse(raw)

  // OTP / verification messages are never sent anywhere.
  if (OTP_RE.test(text)) return ''

  // Drop balance tails before masking digits so "Avl Bal Rs 1,234" disappears
  // as a unit instead of leaving a bare "Rs".
  text = text.replace(
    /\b(?:avl|available|closing|current|updated|total)\s+bal(?:ance)?\b(?:\s*(?:is|:|=))?\s*(?:rs\.?|inr|₹)?\s*[\d,]+(?:\.\d{1,2})?[^.;|]*/gi,
    '[balance]',
  )
  text = text.replace(
    /\bbal(?:ance)?\s*(?:is|:|=)?\s*(?:rs\.?|inr|₹)?\s*[\d,]+(?:\.\d{1,2})?/gi,
    '[balance]',
  )

  // Account / card numbers, including "a/c XX1234" and "card ending 5678".
  text = text.replace(
    /((?:\ba\/c|\bacct|\baccount|\bcard)(?:\s*(?:no\.?|number|ending|xx+|x{2,}))?\s*[:#-]?\s*[xX*]*\s*)\d(?:[\s-]*\d){2,}/gi,
    '$1••••',
  )

  // Bare long digit runs: references, account digits, customer IDs.
  // Amounts with separators (1,25,000.50) are left intact.
  text = text.replace(/\b\d{6,}\b/g, '••••')
  text = text.replace(/\b[xX*]{1,}\d{3,}\b/g, '••••')

  // Explicit transaction references.
  text = text.replace(
    /\b(?:upi\s*)?(?:ref(?:erence)?|rrn|utr|txn|transaction)(?:\.?\s*(?:no\.?|number|id))?\s*[:#-]?\s*[a-z0-9]{6,}\b/gi,
    '[ref]',
  )

  // UPI handles: keep the merchant part, hide the provider suffix.
  text = text.replace(/\b([a-z0-9._-]{3,})@([a-z]{2,})\b/gi, '$1@[upi]')

  text = text.replace(/https?:\/\/\S+/gi, '[link]')
  text = text.replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, '[phone]')

  return collapse(text).slice(0, MAX_AI_TEXT_LENGTH)
}

/** Cheap gate so we never spend a model call on non-financial messages. */
export function shouldAnalyzeSms(raw) {
  const text = redactSmsForAi(raw)
  if (!text || text.length < 12) return false
  if (OTP_RE.test(text)) return false
  return FINANCIAL_RE.test(text)
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function normalizeAiCategory(value, names = SMS_AI_CATEGORIES) {
  return resolveCategoryName(value, names, 'Other')
}

export function clampAiMerchant(value, fallback = '') {
  const cleaned = String(value ?? '')
    .replace(/\[(?:ref|balance|link|phone|upi)\]/gi, ' ')
    .replace(/[•*]{2,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const result = cleaned || String(fallback ?? '').trim()
  return result.slice(0, 60)
}

/**
 * Coerce an untrusted model response into the shape the import policy uses.
 * Returns null when the response is not an object at all.
 */
export function normalizeAiResult(raw, item = {}, categories = SMS_AI_CATEGORIES) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null

  const type = raw.type === 'income' ? 'income' : raw.type === 'expense' ? 'expense' : null
  const amount = Number(raw.amount)
  const confidence = Number(raw.confidence)
  const isTransaction = raw.isTransaction !== false && type !== null

  return {
    isTransaction,
    type,
    amount:
      Number.isFinite(amount) && amount > 0 && amount <= 10_000_000
        ? Math.round(amount * 100) / 100
        : null,
    date: isValidIsoDate(raw.date) ? raw.date : item.date || '',
    merchant: clampAiMerchant(raw.merchant, item.merchant || ''),
    category: normalizeAiCategory(raw.category, categories),
    confidence: Number.isFinite(confidence)
      ? Math.min(1, Math.max(0, confidence))
      : 0,
    reason: typeof raw.reason === 'string' ? raw.reason.slice(0, 180) : '',
  }
}

/** A result can be written to Money only when every required field survived. */
export function isUsableAiEntry(ai) {
  return Boolean(
    ai &&
      ai.isTransaction &&
      (ai.type === 'expense' || ai.type === 'income') &&
      Number.isFinite(ai.amount) &&
      ai.amount > 0 &&
      isValidIsoDate(ai.date),
  )
}

export function clampAutoAddThreshold(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0.9
  return Math.min(1, Math.max(0.5, Math.round(number * 100) / 100))
}

/** Cloudflare account IDs are 32 hex characters, with no scheme or slashes. */
export function normalizeCloudflareAccountId(value) {
  const match = String(value ?? '').match(/\b[0-9a-f]{32}\b/i)
  return match ? match[0].toLowerCase() : ''
}

export function isValidCloudflareAccountId(value) {
  return normalizeCloudflareAccountId(value) !== ''
}

/** Accepts a bare `@cf/...` model id or a URL that contains one. */
export function normalizeSmsAiModel(value) {
  const match = String(value ?? '').match(/@cf\/[a-z0-9][\w./-]*/i)
  return match ? match[0].replace(/[./]+$/, '') : ''
}
