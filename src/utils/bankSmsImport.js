import { BankSms, isBankSmsAvailable } from '@/native/bankSms'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { isSmsAiConfigured } from '@/services/ai/cloudflareSms'
import {
  MAX_ANALYSES_PER_SYNC,
  aiEntryFor,
  aiFailurePatch,
  aiReviewPatch,
  aiSkipPatch,
  analyzeBankSmsItem,
  decideBankSmsAction,
  shouldAnalyzeItem,
  smsAiCategories,
} from '@/utils/bankSmsAi'
import { resolveCategoryName } from '@/utils/categories'

function transactionFingerprints(expense) {
  return [
    ...(Array.isArray(expense.smsFingerprints) ? expense.smsFingerprints : []),
    expense.smsFingerprint,
  ].filter(Boolean)
}

function findExpenseForFingerprint(fingerprint) {
  if (!fingerprint) return null
  return useExpenseStore
    .getState()
    .expenses.find((expense) => transactionFingerprints(expense).includes(fingerprint)) || null
}

function validTransaction(transaction) {
  const amount = Number(transaction?.amount)
  return Boolean(
    transaction?.id &&
      ['expense', 'income'].includes(transaction.type) &&
      Number.isFinite(amount) &&
      amount > 0 &&
      transaction.date,
  )
}

export function getExpenseForSmsFingerprint(fingerprint) {
  return findExpenseForFingerprint(fingerprint)
}

export function attachBankSmsSource(fingerprint, duplicate) {
  const expense = findExpenseForFingerprint(fingerprint)
  if (!expense) return false

  const fingerprints = transactionFingerprints(expense)
  if (duplicate.id && !fingerprints.includes(duplicate.id)) fingerprints.push(duplicate.id)
  const sources = [...new Set([
    ...(Array.isArray(expense.smsSources) ? expense.smsSources : []),
    duplicate.source,
  ].filter(Boolean))]

  useExpenseStore.getState().updateExpense(expense.id, {
    smsFingerprints: fingerprints,
    smsSources: sources,
  })
  return true
}

/**
 * Import one captured alert into Money.
 *
 * Bank alerts are deliberately Money-only: they never create a People ledger
 * row and never use the People category. People stays a manual ledger.
 */
export function importBankSmsTransaction(transaction) {
  if (!validTransaction(transaction)) return false

  const expenseStore = useExpenseStore.getState()
  if (findExpenseForFingerprint(transaction.id)) return true

  const categories = smsAiCategories(useSettingsStore.getState())
  expenseStore.addExpense({
    type: transaction.type,
    amount: Number(transaction.amount),
    category: resolveCategoryName(transaction.category, categories, 'Other'),
    note: transaction.merchant || `Bank SMS from ${transaction.sender || 'bank'}`,
    date: transaction.date,
    source: transaction.aiConfidence != null ? 'bank-sms-ai' : 'bank-sms',
    smsFingerprint: transaction.id,
    smsFingerprints: [transaction.id],
    smsSources: transaction.source ? [transaction.source] : [],
  })
  return true
}

async function patchNativeItem(id, patch) {
  try {
    await BankSms.updateItem({ id, patch })
    return true
  } catch {
    return false
  }
}

async function runAiPass({ items, settings, result, handled, acknowledged }) {
  const candidates = items
    .filter((item) => shouldAnalyzeItem(item))
    .slice(0, MAX_ANALYSES_PER_SYNC)

  for (const item of candidates) {
    // Claim the item first so the local-parser fallback never imports
    // something the AI is about to classify.
    handled.add(item.id)

    try {
      const analysis = await analyzeBankSmsItem(item, settings)
      if (analysis.status === 'skipped') {
        await patchNativeItem(item.id, aiSkipPatch())
        continue
      }

      const decision = decideBankSmsAction(analysis.ai, settings)

      if (decision.action === 'drop') {
        // The model read it and it is not a transaction (promo, balance-only,
        // failed payment). Discard rather than ask the user to review it.
        acknowledged.add(item.id)
        result.dropped += 1
        continue
      }

      if (decision.action === 'auto') {
        const alreadyPresent = Boolean(findExpenseForFingerprint(item.id))
        const imported = importBankSmsTransaction({
          ...item,
          ...aiEntryFor(item, analysis.ai, settings),
        })
        if (imported) {
          if (!alreadyPresent) result.autoAdded += 1
          // Keep the native history entry accurate: cross-provider duplicate
          // matching only considers earlier alerts with status "auto".
          await patchNativeItem(item.id, {
            ...aiReviewPatch(item, analysis.ai, settings),
            status: 'auto',
          })
          acknowledged.add(item.id)
        } else {
          await patchNativeItem(item.id, aiReviewPatch(item, analysis.ai, settings))
          result.reviewed += 1
        }
        continue
      }

      await patchNativeItem(item.id, aiReviewPatch(item, analysis.ai, settings))
      result.reviewed += 1
    } catch (error) {
      await patchNativeItem(item.id, aiFailurePatch(item, error))
      result.failed += 1
      // A failed AI call must not swallow a clear alert: release the claim so
      // the local parser can still import it below.
      handled.delete(item.id)
    }
  }
}

function emptyResult() {
  return { imported: 0, autoAdded: 0, reviewed: 0, failed: 0, dropped: 0 }
}

function asArray(value) {
  return Array.isArray(value) ? value : []
}

/**
 * Pull captured alerts from the native queue and let the AI read them.
 *
 * The AI sees every captured message (redacted) first; the local parser is only
 * used when AI is off or the call failed. Items the AI rejects are discarded,
 * so the review queue only holds real money movements.
 */
export async function syncBankSmsTransactions() {
  if (!isBankSmsAvailable()) return emptyResult()

  const inbox = await BankSms.getInbox()
  const settings = useSettingsStore.getState()
  const pending = asArray(inbox.pending)
  const reviews = asArray(inbox.reviews)
  const autos = asArray(inbox.transactions)

  const result = emptyResult()
  const handled = new Set()
  const acknowledged = new Set()

  if (isSmsAiConfigured(settings)) {
    await runAiPass({
      items: [...pending, ...reviews, ...autos],
      settings,
      result,
      handled,
      acknowledged,
    })
  }

  // Fallback: alerts the local parser understood and the AI did not claim.
  for (const item of autos) {
    if (handled.has(item.id) || acknowledged.has(item.id)) continue
    if (!validTransaction(item)) continue

    const alreadyPresent = Boolean(findExpenseForFingerprint(item.id))
    if (importBankSmsTransaction(item) && !alreadyPresent) result.imported += 1
    acknowledged.add(item.id)
  }

  // AI-only items whose text is gone (pruned or permanently rejected) can no
  // longer be read, so do not leave them stuck in native storage.
  for (const item of pending) {
    if (handled.has(item.id) || acknowledged.has(item.id)) continue
    if (item.text || validTransaction(item)) continue
    acknowledged.add(item.id)
    result.dropped += 1
  }

  if (acknowledged.size > 0) {
    await BankSms.acknowledgeItems({ ids: [...acknowledged] })
  }

  return result
}
