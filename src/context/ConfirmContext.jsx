import { createContext, useCallback, useContext, useState } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

const ConfirmContext = createContext(null)

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null)

  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      setState({ ...options, resolve })
    })
  }, [])

  const close = (result) => {
    state?.resolve(result)
    setState(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <Dialog
          open
          centered
          onClose={() => close(false)}
          title={state.title}
        >
          {state.message && (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {state.message}
            </p>
          )}
          <div className="mt-6 flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => close(false)}
            >
              {state.cancelLabel ?? 'Cancel'}
            </Button>
            <Button
              variant={state.destructive ? 'expense' : 'default'}
              className="flex-1"
              onClick={() => close(true)}
            >
              {state.confirmLabel ?? 'Confirm'}
            </Button>
          </div>
        </Dialog>
      )}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext)
  if (!confirm) {
    throw new Error('useConfirm must be used within ConfirmProvider')
  }
  return confirm
}
