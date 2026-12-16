/**
 * Cloudflare-backed analysis for captured bank alerts.
 *
 * The rules that decide what happens to an analysis live in `bankSmsPolicy.js`
 * and are re-exported here so callers only need one import.
 */

import {
  analyzeSmsWithAi,
  isTransientSmsAiError,
  toFriendlySmsAiError,
} from '@/services/ai/cloudflareSms'
import {
  normalizeAiResult,
  redactSmsForAi,
  shouldAnalyzeSms,
} from '@/utils/smsRedact'
import {
  MAX_AI_ATTEMPTS,
  MAX_ANALYSES_PER_SYNC,
  aiEntryFor,
  aiReviewPatch,
  aiSkipPatch,
  bankSmsNote,
  decideBankSmsAction,
  shouldAnalyzeItem,
  smsAiCategories,
} from '@/utils/bankSmsPolicy'

export {
  MAX_AI_ATTEMPTS,
  MAX_ANALYSES_PER_SYNC,
  aiEntryFor,
  aiReviewPatch,
  aiSkipPatch,
  bankSmsNote,
  decideBankSmsAction,
  shouldAnalyzeItem,
  smsAiCategories,
}

/**
 * Send the locally redacted message to the model and normalize the answer.
 * Returns `{ status: 'skipped' }` when the privacy gate refuses the text.
 */
export async function analyzeBankSmsItem(item, settings) {
  const text = redactSmsForAi(item.text)
  if (!text || !shouldAnalyzeSms(text)) return { status: 'skipped' }

  const categories = smsAiCategories(settings)
  const raw = await analyzeSmsWithAi({ text, item, categories }, settings)
  const ai = normalizeAiResult(raw, item, categories)
  if (!ai) {
    throw new Error('The AI returned an unexpected response.')
  }
  return { status: 'ok', ai }
}

/**
 * On transient failures (offline, timeout, 429) the redacted text is kept so
 * the next sync can retry. Permanent failures clear it immediately.
 */
export function aiFailurePatch(item, error) {
  const transient = isTransientSmsAiError(error)
  return {
    aiStatus: 'failed',
    aiAttempts: (item.aiAttempts || 0) + 1,
    aiReason: toFriendlySmsAiError(error),
    ...(transient ? {} : { text: null }),
  }
}
