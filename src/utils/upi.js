import { formatCurrency } from './formatters'

export function buildUpiPayUrl({ vpa, payeeName, amount, note }) {
  const id = vpa?.trim()
  if (!id) return null

  const params = new URLSearchParams({
    pa: id,
    pn: (payeeName || 'Payee').slice(0, 50),
    cu: 'INR',
  })

  if (amount > 0) params.set('am', Number(amount).toFixed(2))
  if (note) params.set('tn', note.slice(0, 80))

  return `upi://pay?${params.toString()}`
}

/** Lines to append in WhatsApp when requesting payment. */
export function buildUpiShareBlock({ vpa, payeeName, amount, currency, note }) {
  const id = vpa?.trim()
  if (!id) return ''

  const payUrl = buildUpiPayUrl({ vpa: id, payeeName, amount, note })
  let block = '\n*Pay via UPI*\n'
  block += `UPI ID: ${id}\n`
  if (amount > 0) {
    block += `Amount: ${formatCurrency(amount, currency)}\n`
  }
  if (payUrl) block += `Pay link: ${payUrl}\n`
  return block
}
