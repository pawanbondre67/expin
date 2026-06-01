import { useMemo, useState } from 'react'
import { getNetBalance } from '@/utils/calculations'
import { filterRecoverableTransactions } from '@/utils/friendMoney'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowLeft, CheckCircle, Share2 } from 'lucide-react'
import { buildLedgerShareText, shareOnWhatsApp } from '@/utils/whatsapp'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FriendLedger } from '@/components/friends/FriendLedger'
import { GaveMoneyModal } from '@/components/friends/GaveMoneyModal'
import { GotMoneyModal } from '@/components/friends/GotMoneyModal'
import { useConfirm } from '@/context/ConfirmContext'
import { useFriendStore } from '@/store/friendStore'
import { useSettingsStore } from '@/store/settingsStore'
import { formatCurrency } from '@/utils/formatters'
import { getBalanceLabel } from '@/utils/calculations'
import { cn } from '@/lib/utils'

export function FriendDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const friend = useFriendStore((s) => s.friends.find((f) => f.id === id))
  const transactions = useFriendStore((s) => s.transactions)
  const balance = useMemo(
    () => getNetBalance(transactions, id),
    [transactions, id],
  )
  const friendTransactions = useMemo(
    () =>
      transactions
        .filter((t) => t.friendId === id)
        .sort((a, b) => b.createdAt - a.createdAt),
    [transactions, id],
  )
  const settleFriend = useFriendStore((s) => s.settleFriend)
  const currency = useSettingsStore((s) => s.currency)
  const upiId = useSettingsStore((s) => s.upiId)
  const userName = useSettingsStore((s) => s.userName)
  const [gaveOpen, setGaveOpen] = useState(false)
  const [gotOpen, setGotOpen] = useState(false)

  if (!friend) {
    return (
      <div className="text-center">
        <p className="text-slate-500 dark:text-slate-400">Person not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/friends')}>
          Back to people
        </Button>
      </div>
    )
  }

  const label = getBalanceLabel(balance)

  const handleSettle = async () => {
    if (balance === 0) {
      toast('Already settled up')
      return
    }
    const ok = await confirm({
      title: 'Settle up?',
      message: `Record a settlement of ${formatCurrency(Math.abs(balance), currency)} with ${friend.name}? This will clear the current balance.`,
      confirmLabel: 'Settle up',
      cancelLabel: 'Cancel',
    })
    if (!ok) return
    settleFriend(id)
    toast.success('Ledger settled')
  }

  const handleWhatsApp = () => {
    if (balance === 0) {
      toast('Nothing recoverable to request — balance is settled (gifts are not included).')
      return
    }
    const text = buildLedgerShareText(
      friend,
      balance,
      currency,
      filterRecoverableTransactions(friendTransactions),
      { forRecipient: true, upiId, payeeName: userName },
    )
    if (!friend.phone?.trim()) {
      toast.error('Add this person\'s phone number to share directly on WhatsApp')
      return
    }
    shareOnWhatsApp(text, friend.phone)
  }

  return (
    <div className="space-y-6 pb-28">
      <Button variant="ghost" onClick={() => navigate('/friends')} className="-ml-2">
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <Card className="text-center">
        <span className="text-5xl">{friend.avatar}</span>
        <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">{friend.name}</h2>
        {friend.phone && (
          <a
            href={`tel:${friend.phone.replace(/\s/g, '')}`}
            className="mt-1 block text-sm text-accent"
          >
            {friend.phone}
          </a>
        )}
        <Badge
          className="mt-2"
          variant={
            label.color === 'income'
              ? 'income'
              : label.color === 'expense'
                ? 'expense'
                : 'default'
          }
        >
          {label.text}
        </Badge>
        <p
          className={cn(
            'mt-3 font-display text-3xl font-bold',
            balance > 0 && 'text-income',
            balance < 0 && 'text-expense',
            balance === 0 && 'text-slate-400 dark:text-slate-500',
          )}
        >
          {balance === 0
            ? 'All clear'
            : formatCurrency(Math.abs(balance), currency)}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {balance !== 0 && (
            <Button variant="outline" onClick={handleSettle}>
              <CheckCircle className="h-4 w-4" /> Settle up
            </Button>
          )}
          <Button variant="outline" onClick={handleWhatsApp}>
            <Share2 className="h-4 w-4" /> WhatsApp
          </Button>
        </div>
      </Card>

      <div>
        <h3 className="mb-3 font-display text-lg font-semibold text-slate-900 dark:text-white">Ledger</h3>
        <FriendLedger transactions={friendTransactions} friendName={friend.name} />
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-slate-200 bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setGaveOpen(true)}
            className="touch-target rounded-2xl bg-rose-500 py-4 text-base font-semibold text-white shadow-lg active:scale-[0.98]"
          >
            ↑ You Gave
          </button>
          <button
            type="button"
            onClick={() => setGotOpen(true)}
            className="touch-target rounded-2xl bg-emerald-500 py-4 text-base font-semibold text-white shadow-lg active:scale-[0.98]"
          >
            ↓ You Got
          </button>
        </div>
      </div>

      <GaveMoneyModal
        open={gaveOpen}
        onClose={() => setGaveOpen(false)}
        friendId={id}
        friendName={friend.name}
      />
      <GotMoneyModal
        open={gotOpen}
        onClose={() => setGotOpen(false)}
        friendId={id}
        friendName={friend.name}
      />
    </div>
  )
}
