import { formatCurrency } from './formatters'

function extractMobileFromVpa(vpa) {
  const match = vpa?.trim().match(/^(\d{10})@/i)
  return match ? match[1] : null
}

/** Polite payment request text for WhatsApp (no UPI deep links). */
export function buildUpiShareBlock({ vpa, payeeName, amount, currency, note }) {
  const id = vpa?.trim()
  if (!id) return ''

  const mobile = extractMobileFromVpa(id)
  const numAmount = Number(amount)
  const name = (payeeName || '').trim()

  let block = '\n*When you get a chance, please pay via UPI*\n'
  if (name) {
    block += `To: ${name}\n`
  }
  if (numAmount > 0) {
    block += `Amount: *${formatCurrency(numAmount, currency)}*\n`
  }
  block += `UPI ID: *${id}*\n`
  if (mobile) {
    block += `Or mobile: *${mobile}*\n`
  }
  if (note) {
    block += `Note (optional): ${note}\n`
  }
  block +=
    '\nOpen Paytm / PhonePe / Google Pay → Pay to UPI ID or Mobile, enter the details above, and send. Thank you!\n'

  return block
}

/** Plain text for clipboard. */
export function buildUpiCopyText({ vpa, payeeName, amount, currency, note }) {
  const id = vpa?.trim()
  if (!id) return ''

  const mobile = extractMobileFromVpa(id)
  const lines = ['Please pay via UPI:']
  if (Number(amount) > 0) {
    lines.push(`Amount: ${formatCurrency(amount, currency)}`)
  }
  if (payeeName?.trim()) lines.push(`To: ${payeeName.trim()}`)
  lines.push(`UPI ID: ${id}`)
  if (mobile) lines.push(`Mobile: ${mobile}`)
  if (note) lines.push(`Note: ${note}`)
  return lines.join('\n')
}
