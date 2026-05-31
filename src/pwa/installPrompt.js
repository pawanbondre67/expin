/** Capture beforeinstallprompt as early as possible (before React mounts). */
let deferredPrompt = null
const listeners = new Set()

export function initPwaInstallCapture() {
  if (typeof window === 'undefined') return

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event
    listeners.forEach((listener) => listener({ type: 'available', event }))
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    listeners.forEach((listener) => listener({ type: 'installed' }))
  })
}

export function getDeferredInstallPrompt() {
  return deferredPrompt
}

export function subscribeInstallPrompt(listener) {
  listeners.add(listener)
  if (deferredPrompt) {
    listener({ type: 'available', event: deferredPrompt })
  }
  return () => listeners.delete(listener)
}

export function clearDeferredInstallPrompt() {
  deferredPrompt = null
}

export function isStandaloneDisplayMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  )
}

export function isIosDevice() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
}

export function isAndroidDevice() {
  return /android/i.test(window.navigator.userAgent)
}

export function isMobileDevice() {
  return isAndroidDevice() || isIosDevice()
}

export function supportsInstallPromptApi() {
  return 'onbeforeinstallprompt' in window
}

export async function checkServiceWorkerActive() {
  if (!('serviceWorker' in navigator)) return false
  try {
    const registration = await navigator.serviceWorker.getRegistration()
    return Boolean(registration?.active)
  } catch {
    return false
  }
}
