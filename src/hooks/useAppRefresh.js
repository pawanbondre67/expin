import { useCallback } from 'react'
import toast from 'react-hot-toast'
import { isBankSmsAvailable } from '@/native/bankSms'
import { syncBankSmsTransactions } from '@/utils/bankSmsImport'
import { BANK_SMS_SYNC_EVENT } from '@/hooks/useBankSmsSync'

/**
 * "Refresh" for the installed app.
 *
 * The app is local-first and its WebView has no reload control, so a refresh
 * means: drain anything the native receiver captured, run the AI/parser pass,
 * and re-announce the result so open views update. In a browser there is
 * nothing to pull, so it reloads the page instead.
 */
export function useAppRefresh() {
  return useCallback(async () => {
    if (!isBankSmsAvailable()) {
      window.location.reload()
      return null
    }

    try {
      const result = await syncBankSmsTransactions()
      window.dispatchEvent(
        new CustomEvent(BANK_SMS_SYNC_EVENT, { detail: result }),
      )

      const added = result.imported + result.autoAdded
      if (added > 0) {
        toast.success(
          `Added ${added} new transaction${added === 1 ? '' : 's'}`,
        )
      } else if (result.reviewed > 0) {
        toast(
          `${result.reviewed} alert${result.reviewed === 1 ? '' : 's'} need your review`,
        )
      } else {
        toast('No new bank alerts', { icon: '✅' })
      }
      return result
    } catch {
      toast.error('Could not check for new bank alerts')
      return null
    }
  }, [])
}
