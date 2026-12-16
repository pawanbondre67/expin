import { useEffect, useRef, useState } from 'react'

const ACTIVATION_DISTANCE = 72
const MAX_DISTANCE = 110

export const PULL_ACTIVATION_DISTANCE = ACTIVATION_DISTANCE

/**
 * Pull-to-refresh for the main scroll container.
 *
 * The installed app is a single WebView page, so there is no browser chrome to
 * reload with and no native refresh — the only way to pick up a newly arrived
 * bank alert is to re-run the import. This adds the standard gesture: drag down
 * from the very top, and the callback runs once released past the threshold.
 */
export function usePullToRefresh(onRefresh, { enabled = true } = {}) {
  const [distance, setDistance] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const startYRef = useRef(null)
  const distanceRef = useRef(0)

  useEffect(() => {
    if (!enabled) return undefined

    const start = (event) => {
      startYRef.current =
        window.scrollY <= 0 && event.touches.length === 1
          ? event.touches[0].clientY
          : null
    }

    const move = (event) => {
      if (startYRef.current == null) return
      const delta = event.touches[0].clientY - startYRef.current
      if (delta <= 0 || window.scrollY > 0) {
        distanceRef.current = 0
        setDistance(0)
        return
      }
      // Track the finger at half speed, which reads as "pull", not "scroll".
      const next = Math.min(MAX_DISTANCE, delta * 0.5)
      distanceRef.current = next
      setDistance(next)
    }

    const finish = async () => {
      if (startYRef.current == null) return
      startYRef.current = null
      const triggered = distanceRef.current >= ACTIVATION_DISTANCE
      distanceRef.current = 0
      setDistance(0)
      if (!triggered) return

      setRefreshing(true)
      try {
        await onRefresh?.()
      } finally {
        setRefreshing(false)
      }
    }

    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    window.addEventListener('touchend', finish)
    window.addEventListener('touchcancel', finish)

    return () => {
      window.removeEventListener('touchstart', start)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', finish)
      window.removeEventListener('touchcancel', finish)
    }
  }, [enabled, onRefresh])

  return {
    distance,
    refreshing,
    ready: distance >= ACTIVATION_DISTANCE,
  }
}
