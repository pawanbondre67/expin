/**
 * Pure import policy for bank alerts.
 *
 * Kept dependency-free (no Capacitor, no network) so it can be unit-tested and
 * so the rules stay readable in one place:
 *   - AI reads the message first; the local parser is only a fallback hint.
 *   - Bank SMS can only ever create Money entries, never People ledger rows.
 *   - The "People" category is never assigned to an imported alert.
 *   - A clear result is auto-added; anything else waits in review.
 */

import { resolveCategoryName, mergeCategories, PEOPLE_CATEGORY } from './categories.js'
import { clampAutoAddThreshold, isUsableAiEntry } from './smsRedact.js'

export const MAX_AI_ATTEMPTS = 3

/**
 * One sync handles a normal day of alerts. Each analysis is roughly 4 neurons
 * on Llama 3.1 8B, so 20 per sync stays far inside the free plan.
 */
export const MAX_ANALYSES_PER_SYNC = 20

/**
 * The note answers the one question a bank alert leaves open: who was on the
 * other side of the money. Sent money reads "To RAHUL SHARMA", received money
 * reads "From RAHUL SHARMA", and a name-less message falls back to the sender.
 */
export function bankSmsNote({ type, merchant, sender } = {}) {
  const counterparty = String(merchant || '').trim()
  if (counterparty) {
    return `${type === 'income' ? 'From' : 'To'} ${counterparty}`
  }
  const bank = String(sender || '').trim()
  return bank ? `Bank SMS from ${bank}` : 'Bank SMS'
}

/** The app's categories minus People, which bank alerts must never use. */
export function smsAiCategories(settings) {  return mergeCategories(settings?.customCategories)
    .map((category) => category.name)
    .filter((name) => name !== PEOPLE_CATEGORY)
}

/**
 * AI-first: any item that still holds redacted text is analyzed, whether the
 * local parser was confident about it or not. Items are only skipped after a
 * result, after repeated failures, or once their text has been pruned.
 */
export function shouldAnalyzeItem(item) {
  if (!item?.text) return false
  if (item.aiStatus === 'done' || item.aiStatus === 'skipped') return false
  return (item.aiAttempts || 0) < MAX_AI_ATTEMPTS
}

/**
 * `drop` means the AI read the message and it is not a transaction at all
 * (promo, OTP, balance-only, failed payment): discard it instead of asking the
 * user to review something that should not become an expense.
 */
export function decideBankSmsAction(ai, settings) {
  if (!ai || ai.isTransaction === false) return { action: 'drop', ai }
  if (!isUsableAiEntry(ai)) return { action: 'review', ai }

  const threshold = clampAutoAddThreshold(settings?.smsAiAutoAddThreshold)
  return ai.confidence >= threshold
    ? { action: 'auto', ai }
    : { action: 'review', ai }
}

/** Fields for a normal Money expense. No People linkage is ever included. */
export function aiEntryFor(item, ai, settings) {
  return {
    type: ai.type,
    amount: ai.amount,
    category: resolveCategoryName(ai.category, smsAiCategories(settings), 'Other'),
    note: ai.merchant || item.merchant || `Bank SMS from ${item.sender || 'bank'}`,
    date: ai.date,
    aiConfidence: ai.confidence,
  }
}

/** Patch applied to the native review item so the UI can pre-fill from AI. */
export function aiReviewPatch(item, ai, settings) {
  return {
    status: 'review',
    type: ai.type || item.type,
    amount: ai.amount ?? item.amount,
    date: ai.date || item.date,
    merchant: ai.merchant || item.merchant,
    category: ai.category,
    aiStatus: 'done',
    aiConfidence: ai.confidence,
    aiReason: ai.reason || '',
    aiModel: settings?.smsAiModel || '',
    text: null,
  }
}

/** The redaction gate refused the text (for example, it looked like an OTP). */
export function aiSkipPatch() {
  return { aiStatus: 'skipped', text: null }
}
