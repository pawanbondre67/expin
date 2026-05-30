import { useMemo } from 'react'
import { useFriendStore } from '@/store/friendStore'
import { getNetBalance } from '@/utils/calculations'

export function useFriends() {
  const friends = useFriendStore((s) => s.friends)
  const transactions = useFriendStore((s) => s.transactions)

  const balances = useMemo(
    () =>
      friends.map((friend) => ({
        friend,
        balance: getNetBalance(transactions, friend.id),
      })),
    [friends, transactions],
  )

  return { friends, balances }
}
