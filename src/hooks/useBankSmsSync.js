import { useCallback, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import { App } from '@capacitor/app'
import { isBankSmsAvailable } from '@/native/bankSms'
import { syncBankSmsTransactions } from '@/utils/bankSmsImport'

export const BANK_SMS_SYNC_EVENT = 'expin:bank-sms-synced'

/**
 * Pulls captured bank alerts when the app is opened or brought back to the
 * foreground.
 *
 * There is deliberately no timer: the native receiver queues alerts while the
 * app is closed, and this sync drains the queue on the next open. "Sync today"
 * in Settings reads the SMS inbox on demand.
 */
export function useBankSmsSync() {
  const available = isBankSmsAvailable()
  const runningRef = useRef(null)
  const errorShownRef = useRef(false)

  const run = useCallback(() => {
    if (!available) return Promise.resolve(null)
    if (runningRef.current) return runningRef.current

    const task = syncBankSmsTransactions()
      .then((result) => {
        errorShownRef.current = false
        if (result.imported > 0) {
          toast.success(
            `Imported ${result.imported} bank transaction${result.imported === 1 ? '' : 's'}`,
          )
        }
        if (result.autoAdded > 0) {
          toast.success(
            `AI added ${result.autoAdded} transaction${result.autoAdded === 1 ? '' : 's'}`,
          )
        }
        window.dispatchEvent(
          new CustomEvent(BANK_SMS_SYNC_EVENT, { detail: result }),
        )
        return result
      })
      .catch(() => {
        if (!errorShownRef.current) {
          toast.error('Could not sync captured bank transactions')
          errorShownRef.current = true
        }
        return null
      })
      .finally(() => {
        runningRef.current = null
      })

    runningRef.current = task
    return task
  }, [available])

  useEffect(() => {
    if (!available) return undefined

    run()

    const onWake = () => {
      if (document.visibilityState === 'visible') run()
    }

    document.addEventListener('visibilitychange', onWake)

    let appHandle = null
    let cancelled = false
    App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) run()
    })
      .then((handle) => {
        if (cancelled) handle.remove()
        else appHandle = handle
      })
      .catch(() => {})

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onWake)
      appHandle?.remove()
    }
  }, [available, run])

  return { syncNow: run }
}
