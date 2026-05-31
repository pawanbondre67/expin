import { formatCurrency } from './formatters'
import { getBalanceLabel } from './calculations'
import { filterRecoverableTransactions } from './friendMoney'
import { buildUpiShareBlock } from './upi'

/** Digits-only phone for wa.me (adds +91 for 10-digit IN numbers). */
export function toWhatsAppPhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return null
  if (digits.length === 10) digits = `91${digits}`
  return digits
}

export function buildLedgerShareText(
  friend,
  balance,
  currency,
  transactions,
  { forRecipient = false, upiId = '', payeeName = '' } = {},
) {
  const amount =
    balance === 0
      ? 'Settled up'
      : formatCurrency(Math.abs(balance), currency)

  let text = `*Expin Ledger — ${friend.name}*\n`

  if (forRecipient) {
    if (balance > 0) text += `You owe me: *${amount}*\n\n`
    else if (balance < 0) text += `I owe you: *${amount}*\n\n`
    else text += `We're all settled up!\n\n`
  } else {
    const label = getBalanceLabel(balance)
    text += `${label.text}: ${amount}\n\n`
  }

  const recoverable = filterRecoverableTransactions(transactions)

  if (recoverable.length > 0) {
    text += '*Recent entries:*\n'
    recoverable.slice(0, 8).forEach((t) => {
      const entryNote = t.note || t.date
      if (forRecipient) {
        const line =
          t.type === 'gave'
            ? `• I paid you ${formatCurrency(t.amount, currency)}`
            : `• You paid me ${formatCurrency(t.amount, currency)}`
        text += `${line} — ${entryNote}\n`
      } else {
        const sign = t.type === 'got' ? '+' : '-'
        text += `• ${t.type === 'gave' ? 'You gave' : 'You got'} ${sign}${formatCurrency(t.amount, currency)} — ${entryNote}\n`
      }
    })
  }

  if (forRecipient && upiId?.trim() && balance > 0) {
    text += buildUpiShareBlock({
      vpa: upiId,
      payeeName,
      amount: Math.abs(balance),
      currency,
      note: `Expin — ${friend.name}`,
    })
  }

  text += '\n_Sent from Expin_'
  return text
}

export function shareOnWhatsApp(text, phone) {
  const waPhone = toWhatsAppPhone(phone)
  const url = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`
  window.open(url, '_blank', 'noopener')
}
