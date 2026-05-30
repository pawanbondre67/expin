/** @returns {boolean} */
export function isSecureContext() {
  return typeof window !== 'undefined' && window.isSecureContext === true
}

function hasContactPickerApi() {
  return (
    typeof navigator !== 'undefined' &&
    navigator.contacts != null &&
    typeof navigator.contacts.select === 'function'
  )
}

export function isAndroid() {
  return /Android/i.test(navigator?.userAgent || '')
}

export function isChromeOnAndroid() {
  const ua = navigator?.userAgent || ''
  return (
    /Android/i.test(ua) &&
    /Chrome/i.test(ua) &&
    !/Edg|OPR|SamsungBrowser|Firefox/i.test(ua)
  )
}

/**
 * Why the native contact picker may be unavailable.
 * @returns {{ canPick: boolean, reason: 'ready' | 'insecure' | 'browser' | 'unsupported', hint: string }}
 */
export function getContactPickerStatus() {
  if (typeof window === 'undefined') {
    return {
      canPick: false,
      reason: 'unsupported',
      hint: 'Open the app in a browser.',
    }
  }

  if (!isSecureContext()) {
    return {
      canPick: false,
      reason: 'insecure',
      hint:
        'Contact picker needs HTTPS. On your PC run npm run dev:https, then on your phone open the https:// address (not http://). Accept the security warning once.',
    }
  }

  if (hasContactPickerApi()) {
    return {
      canPick: true,
      reason: 'ready',
      hint: 'Select contacts from your phone.',
    }
  }

  if (isChromeOnAndroid()) {
    return {
      canPick: false,
      reason: 'unsupported',
      hint: 'Update Google Chrome, or import a .vcf file from the Contacts app.',
    }
  }

  if (isAndroid()) {
    return {
      canPick: false,
      reason: 'browser',
      hint: 'Use Google Chrome on Android for “Pick from device”, or import a .vcf file.',
    }
  }

  return {
    canPick: false,
    reason: 'unsupported',
    hint: 'Export contacts as .vcf from your phone and import below.',
  }
}

/** @deprecated use getContactPickerStatus().canPick */
export function isContactPickerSupported() {
  return getContactPickerStatus().canPick
}

/**
 * Normalize phone for duplicate checks (digits only, last 10 for IN-style numbers).
 */
export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  if (digits.length >= 10) return digits.slice(-10)
  return digits
}

/**
 * @returns {Promise<Array<{ name: string, phone: string, email?: string }>>}
 */
export async function pickContactsFromDevice() {
  const status = getContactPickerStatus()
  if (status.reason === 'insecure') {
    throw new Error('INSECURE_CONTEXT')
  }
  if (!status.canPick) {
    throw new Error('CONTACT_PICKER_UNSUPPORTED')
  }

  const selected = await navigator.contacts.select(
    ['name', 'tel', 'email'],
    { multiple: true },
  )

  return selected
    .map((c) => ({
      name: c.name?.[0] || '',
      phone: c.tel?.[0] || '',
      email: c.email?.[0] || '',
    }))
    .filter((c) => c.name.trim())
}

/**
 * Parse a simple vCard (.vcf) export from the phone contacts app.
 * @returns {Array<{ name: string, phone: string, email?: string }>}
 */
export function parseVCardFile(text) {
  const cards = text.split(/BEGIN:VCARD/i)
  const results = []

  for (const block of cards) {
    if (!block.trim()) continue

    const fn =
      block.match(/^FN[^:]*:(.+)$/im)?.[1]?.trim() ||
      block.match(/^N[^:]*:([^;\r\n]+)/im)?.[1]?.trim()?.replace(/;/g, ' ')

    const tel =
      block.match(/^TEL[^:]*:([+\d\s()-]+)/im)?.[1]?.trim() ||
      block.match(/^item\d+\.TEL[^:]*:([+\d\s()-]+)/im)?.[1]?.trim()

    const email = block.match(/^EMAIL[^:]*:([^\r\n]+)/im)?.[1]?.trim()

    const name = fn?.replace(/\\/g, '')?.trim()
    if (!name) continue

    results.push({
      name,
      phone: tel || '',
      email: email || '',
    })
  }

  return results
}

export function readContactsFromVCardFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        resolve(parseVCardFile(reader.result))
      } catch (e) {
        reject(e)
      }
    }
    reader.onerror = reject
    reader.readAsText(file)
  })
}

/** Pick initials or emoji-style avatar from name */
export function avatarFromName(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return parts[0]?.slice(0, 2).toUpperCase() || '👤'
}
