import assert from 'node:assert/strict'
import {
  isUsableAiEntry,
  isValidCloudflareAccountId,
  normalizeAiCategory,
  normalizeAiResult,
  normalizeCloudflareAccountId,
  normalizeSmsAiModel,
  redactSmsForAi,
  shouldAnalyzeSms,
} from '../src/utils/smsRedact.js'
import {
  MAX_AI_ATTEMPTS,
  bankSmsNote,
  decideBankSmsAction,
  shouldAnalyzeItem,
} from '../src/utils/bankSmsPolicy.js'

const sample =
  'HDFC Bank: Rs.450.00 debited from a/c XX1234 on 12-12-26 to SWIGGY. Avl Bal Rs 12,345.67. Ref 123456789012'

const redacted = redactSmsForAi(sample)
assert.ok(redacted.includes('SWIGGY'), 'merchant should survive redaction')
assert.ok(redacted.includes('450.00'), 'amount should survive redaction')
assert.ok(!redacted.includes('123456789012'), 'reference must be masked')
assert.ok(!redacted.includes('XX1234'), 'account digits must be masked')
assert.ok(!redacted.includes('12,345.67'), 'balance must be removed')
assert.ok(redacted.includes('[balance]'), 'balance marker expected')

assert.equal(
  redactSmsForAi('123456 is your OTP for a transaction of Rs 500'),
  '',
  'OTP messages are dropped',
)
assert.equal(shouldAnalyzeSms('Hey, are we still meeting tomorrow?'), false)
assert.equal(shouldAnalyzeSms(sample), true)

assert.equal(normalizeAiCategory('people'), 'Other')
assert.equal(normalizeAiCategory('food'), 'Food')

// Account IDs and model names must survive a URL pasted into Settings.
assert.equal(normalizeCloudflareAccountId('http://localhost:5174/'), '')
assert.equal(normalizeCloudflareAccountId(''), '')
assert.equal(normalizeCloudflareAccountId('5135545BDB984857DE5F7321554A36A7'), '5135545bdb984857de5f7321554a36a7')
assert.equal(
  normalizeCloudflareAccountId(
    'https://dash.cloudflare.com/5135545bdb984857de5f7321554a36a7/ai/workers-ai',
  ),
  '5135545bdb984857de5f7321554a36a7',
)
assert.equal(isValidCloudflareAccountId('http://localhost:5174/'), false)
assert.equal(isValidCloudflareAccountId('5135545bdb984857de5f7321554a36a7'), true)
assert.equal(
  normalizeSmsAiModel(
    'https://api.cloudflare.com/client/v4/accounts/x/ai/run/@cf/meta/llama-3.1-8b-instruct',
  ),
  '@cf/meta/llama-3.1-8b-instruct',
)
assert.equal(normalizeSmsAiModel('@cf/meta/llama-3.3-70b-instruct-fp8-fast'), '@cf/meta/llama-3.3-70b-instruct-fp8-fast')
assert.equal(normalizeSmsAiModel('http://localhost:5174/'), '')

const ai = normalizeAiResult(
  {
    isTransaction: true,
    type: 'expense',
    amount: '450.009',
    date: '2026-12-12',
    merchant: '  SWIGGY  ',
    category: 'Food',
    confidence: 1.7,
    reason: 'debit',
  },
  {},
)
assert.ok(ai)
assert.equal(ai.amount, 450.01)
assert.equal(ai.confidence, 1)
assert.equal(ai.merchant, 'SWIGGY')
assert.equal(isUsableAiEntry(ai), true)

const badDate = normalizeAiResult(
  { isTransaction: true, type: 'expense', amount: 10, date: '2026-02-31' },
  { date: '2026-12-15' },
)
assert.equal(badDate.date, '2026-12-15', 'invalid date falls back to the alert date')

const notATransaction = normalizeAiResult(
  { isTransaction: false, type: 'none', confidence: 0.99 },
  {},
)
assert.equal(isUsableAiEntry(notATransaction), false)

// --- Import policy: AI reads first, parser is the fallback -------------------
const settings = { smsAiAutoAddThreshold: 0.9 }

const confident = normalizeAiResult(
  {
    isTransaction: true,
    type: 'expense',
    amount: 450,
    date: '2026-12-12',
    merchant: 'SWIGGY',
    category: 'Food',
    confidence: 0.95,
  },
  {},
)
assert.equal(decideBankSmsAction(confident, settings).action, 'auto')
assert.equal(
  decideBankSmsAction({ ...confident, confidence: 0.6 }, settings).action,
  'review',
  'a usable but unsure result waits in review',
)
assert.equal(
  decideBankSmsAction(notATransaction, settings).action,
  'drop',
  'a message that is not a transaction is discarded, not reviewed',
)
assert.equal(
  decideBankSmsAction(null, settings).action,
  'drop',
  'nothing usable from the model means nothing to review',
)

// Only items that still hold redacted text are worth an AI call.
assert.equal(shouldAnalyzeItem({ text: 'Rs 450 debited', status: 'pending' }), true)
assert.equal(shouldAnalyzeItem({ text: 'Rs 450 debited', aiStatus: 'done' }), false)
assert.equal(shouldAnalyzeItem({ text: null, status: 'review' }), false)
assert.equal(shouldAnalyzeItem({}), false)
assert.equal(
  shouldAnalyzeItem({ text: 'x', aiAttempts: MAX_AI_ATTEMPTS }),
  false,
  'stop retrying after the attempt limit',
)

// The note names the other side of the transfer, in the right direction.
assert.equal(
  bankSmsNote({ type: 'expense', merchant: 'SWIGGY', sender: 'HDFCBK' }),
  'To SWIGGY',
)
assert.equal(
  bankSmsNote({ type: 'income', merchant: 'RAHUL SHARMA', sender: 'HDFCBK' }),
  'From RAHUL SHARMA',
)
assert.equal(
  bankSmsNote({ type: 'expense', merchant: '', sender: 'SBI' }),
  'Bank SMS from SBI',
  'no counterparty falls back to the sender',
)
assert.equal(bankSmsNote({}), 'Bank SMS')

console.log('sms logic checks passed')
