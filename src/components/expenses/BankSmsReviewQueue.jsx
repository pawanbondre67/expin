import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Check, X } from 'lucide-react'
import { BankSms, isBankSmsAvailable } from '@/native/bankSms'
import { useExpenseStore } from '@/store/expenseStore'
import { useSettingsStore } from '@/store/settingsStore'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { CategorySelect } from '@/components/categories/CategorySelect'
import {
  attachBankSmsSource,
  getExpenseForSmsFingerprint,
  importBankSmsTransaction,
} from '@/utils/bankSmsImport'
import { bankSmsNote } from '@/utils/bankSmsAi'
import { BANK_SMS_SYNC_EVENT } from '@/hooks/useBankSmsSync'

export function BankSmsReviewQueue() {
  const [items, setItems] = useState([])
  const [drafts, setDrafts] = useState({})
  const addExpense = useExpenseStore((state) => state.addExpense)
  const currency = useSettingsStore((state) => state.currency)
  const available = isBankSmsAvailable()

  const refresh = useCallback(async () => {
    if (!available) return
    const inbox = await BankSms.getInbox()
    setItems((current) => {
      const currentById = new Map(current.map((item) => [item.id, item]))
      return inbox.reviews.map((item) => {
        const clean = { ...item }
        delete clean.text
        const existing = currentById.get(item.id)
        if (!existing) return clean
        // When AI has just finished, replace the draft so its fields show up.
        if (clean.aiStatus === 'done' && existing.aiStatus !== 'done') return clean
        return {
          ...existing,
          aiStatus: clean.aiStatus,
          aiAttempts: clean.aiAttempts,
          aiReason: clean.aiReason,
          aiConfidence: clean.aiConfidence,
        }
      })
    })
  }, [available])

  useEffect(() => {
    if (!available) return undefined
    let active = true
    const load = () => {
      refresh().catch(() => {
        if (active) toast.error('Could not load bank transactions for review')
      })
    }
    load()
    const onSync = () => load()
    window.addEventListener(BANK_SMS_SYNC_EVENT, onSync)
    window.addEventListener('focus', onSync)
    document.addEventListener('visibilitychange', onSync)
    return () => {
      active = false
      window.removeEventListener(BANK_SMS_SYNC_EVENT, onSync)
      window.removeEventListener('focus', onSync)
      document.removeEventListener('visibilitychange', onSync)
    }
  }, [available, refresh])

  const getDraft = (item) => drafts[item.id] || item
  const updateDraft = (item, key, value) => {
    setDrafts((current) => ({
      ...current,
      [item.id]: { ...item, ...current[item.id], [key]: value },
    }))
  }

  const resolveItem = async (item, confirm) => {
    try {
      const draft = getDraft(item)
      if (confirm) {
        if (!['expense', 'income'].includes(draft.type)) {
          toast.error('Choose whether this transaction is income or expense')
          return
        }
        const amount = Number(draft.amount)
        if (!Number.isFinite(amount) || amount <= 0) {
          toast.error('Enter a valid transaction amount')
          return
        }
        if (!draft.date) {
          toast.error('Choose the transaction date')
          return
        }
        const alreadyAdded = useExpenseStore
          .getState()
          .expenses.some(
            (expense) =>
              expense.smsFingerprint === item.id ||
              expense.smsFingerprints?.includes(item.id),
          )
        if (!alreadyAdded) {
          addExpense({
            type: draft.type,
            amount,
            category: draft.category || 'Other',
            note: bankSmsNote({
              type: draft.type,
              merchant: draft.merchant,
              sender: draft.sender,
            }),
            date: draft.date,
            source: 'bank-sms',
            smsFingerprint: item.id,
            smsFingerprints: [item.id],
            smsSources: item.source ? [item.source] : [],
          })
        }
      }
      await BankSms.acknowledgeItems({ ids: [item.id] })
      setItems((current) => current.filter((entry) => entry.id !== item.id))
      setDrafts((current) => {
        const next = { ...current }
        delete next[item.id]
        return next
      })
      toast.success(confirm ? 'Transaction added' : 'Bank alert dismissed')
    } catch {
      toast.error('Could not save your bank transaction decision')
    }
  }

  const handleUseExistingTransaction = async (item) => {
    try {
      let existing = getExpenseForSmsFingerprint(item.duplicateOf)
      let relatedSmsIds = [item.id]

      if (!existing) {
        const inbox = await BankSms.getInbox()
        const original = inbox.transactions.find(
          (transaction) => transaction.id === item.duplicateOf,
        )
        if (original && importBankSmsTransaction(original)) {
          existing = getExpenseForSmsFingerprint(item.duplicateOf)
          relatedSmsIds.push(original.id)
        }
      }

      if (!existing || !attachBankSmsSource(item.duplicateOf, item)) {
        toast.error('The earlier transaction is unavailable. Add this alert separately or dismiss it.')
        return
      }

      await BankSms.acknowledgeItems({ ids: relatedSmsIds })
      setItems((current) => current.filter((entry) => entry.id !== item.id))
      setDrafts((current) => {
        const next = { ...current }
        delete next[item.id]
        return next
      })
      toast.success('Both alerts linked to the existing transaction')
    } catch {
      toast.error('Could not link this alert to the existing transaction')
    }
  }

  if (!available || items.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">Needs your review</CardTitle>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Check the transaction details before adding it to Money. Bank alerts
              never create People ledger entries.
            </p>
          </div>
          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-amber-100 px-2 text-sm font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            {items.length}
          </span>
        </div>
      </CardHeader>
      <div className="space-y-4">
        {items.map((item) => {
          const draft = getDraft(item)
          const isPossibleDuplicate = Boolean(item.duplicateOf)
          const parsedAmount = Number(draft.amount)
          const amountLabel =
            Number.isFinite(parsedAmount) && parsedAmount > 0
              ? `${currency}${parsedAmount.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : 'Amount needs checking'

          return (
            <article
              key={item.id}
              className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900 dark:bg-amber-950/15 sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                    {draft.merchant || 'Transaction description not identified'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {item.sender || 'Bank alert'}
                    {draft.date ? ` · ${draft.date}` : ''}
                  </p>
                  {item.aiStatus === 'done' && (
                    <p className="mt-1 text-xs font-medium text-accent">
                      Analyzed by AI · {Math.round((item.aiConfidence || 0) * 100)}%
                      {item.aiReason ? ` · ${item.aiReason}` : ''}
                    </p>
                  )}
                  {item.aiStatus === 'failed' && item.aiReason && (
                    <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                      AI: {item.aiReason}
                    </p>
                  )}
                </div>
                <p className="shrink-0 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                  {amountLabel}
                </p>
              </div>

              <div
                role="group"
                aria-label="Transaction type"
                className="grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  aria-pressed={draft.type === 'expense'}
                  onClick={() => updateDraft(item, 'type', 'expense')}
                  className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                    draft.type === 'expense'
                      ? 'border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <ArrowUpRight className="h-4 w-4" />
                  Expense
                </button>
                <button
                  type="button"
                  aria-pressed={draft.type === 'income'}
                  onClick={() => updateDraft(item, 'type', 'income')}
                  className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                    draft.type === 'income'
                      ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <ArrowDownLeft className="h-4 w-4" />
                  Income
                </button>
              </div>

              {item.reason && (
                <div className="flex items-start gap-2 rounded-xl bg-amber-100/70 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{item.reason}</p>
                </div>
              )}

              {isPossibleDuplicate && (
                <div className="rounded-xl border border-amber-200 bg-white/70 p-3 text-sm dark:border-amber-900 dark:bg-slate-900/60">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    Possible matching alert
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    Earlier message: {item.duplicateMerchant || 'Transaction alert'}
                    {' · '}
                    {item.duplicateSender || item.duplicateSource || 'another provider'}
                  </p>
                  {item.duplicateMatch === 'reference' && (
                    <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                      The transaction references match.
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor={`sms-amount-${item.id}`}>Amount</Label>
                  <Input
                    id={`sms-amount-${item.id}`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={draft.amount ?? ''}
                    onChange={(event) => updateDraft(item, 'amount', event.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor={`sms-date-${item.id}`}>Date</Label>
                  <Input
                    id={`sms-date-${item.id}`}
                    type="date"
                    value={draft.date || ''}
                    onChange={(event) => updateDraft(item, 'date', event.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor={`sms-merchant-${item.id}`}>
                    {draft.type === 'income' ? 'Received from' : 'Paid to'}
                  </Label>
                  <Input
                    id={`sms-merchant-${item.id}`}
                    value={draft.merchant || ''}
                    placeholder="Merchant or person name"
                    onChange={(event) => updateDraft(item, 'merchant', event.target.value)}
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <CategorySelect
                    value={draft.category || 'Other'}
                    onChange={(event) =>
                      updateDraft(item, 'category', event.target.value)
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-amber-200 pt-3 dark:border-amber-900 sm:flex-row">
                <Button
                  type="button"
                  className={isPossibleDuplicate ? 'sm:flex-1' : 'flex-1'}
                  variant="outline"
                  onClick={() => resolveItem(item, false)}
                >
                  <X className="h-4 w-4" />
                  Dismiss alert
                </Button>
                {isPossibleDuplicate && (
                  <Button
                    type="button"
                    className="sm:flex-1"
                    variant="outline"
                    onClick={() => resolveItem(item, true)}
                  >
                    Add separately
                  </Button>
                )}
                {isPossibleDuplicate ? (
                  <Button
                    type="button"
                    className="sm:flex-1"
                    onClick={() => handleUseExistingTransaction(item)}
                  >
                    <Check className="h-4 w-4" />
                    Use existing
                  </Button>
                ) : (
                <Button
                  type="button"
                  className="flex-1"
                  onClick={() => resolveItem(item, true)}
                >
                  <Check className="h-4 w-4" />
                  Confirm and add
                </Button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </Card>
  )
}
