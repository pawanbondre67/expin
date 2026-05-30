import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './button'

export function Dialog({ open, onClose, title, children, className, centered = false }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-50 flex justify-center',
        centered ? 'items-center p-4' : 'items-end sm:items-center sm:p-4',
      )}
    >
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        className={cn(
          'relative z-10 flex w-full flex-col bg-white shadow-2xl dark:bg-slate-900',
          centered
            ? 'max-w-sm rounded-2xl'
            : 'max-h-[min(92dvh,calc(100dvh-env(safe-area-inset-bottom)-1rem))] max-w-md rounded-t-3xl sm:rounded-2xl',
          className,
        )}
        role="dialog"
        aria-modal
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-6 pb-4 pt-6 dark:border-slate-800">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            {title}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </Button>
        </div>
        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-4',
            centered
              ? 'pb-6'
              : 'pb-[max(1.5rem,env(safe-area-inset-bottom))]',
          )}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}
