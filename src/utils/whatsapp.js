import { formatCurrency } from './formatters'
import { getBalanceLabel } from './calculations'

export function buildLedgerShareText(friend, balance, currency, transactions) {
  const label = getBalanceLabel(balance)
  const amount =
    balance === 0
      ? 'Settled up'
      : formatCurrency(Math.abs(balance), currency)

  let text = `*Expin Ledger — ${friend.name}*\n`
  text += `${label.text}: ${amount}\n\n`

  if (transactions.length > 0) {
    text += '*Recent entries:*\n'
    transactions.slice(0, 8).forEach((t) => {
      const sign = t.type === 'got' ? '+' : '-'
      text += `• ${t.type === 'gave' ? 'You gave' : 'You got'} ${sign}${formatCurrency(t.amount, currency)} — ${t.note || t.date}\n`
    })
  }

  text += '\n_Sent from Expin expense tracker_'
  return text
}

export function shareOnWhatsApp(text) {
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
}
