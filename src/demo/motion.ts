import { useEffect, useEffectEvent, useState } from 'react'
import { createClock } from 'totemui-react'
import { usePrefersReducedMotion } from '../lib/internal/state.js'

export const clock = createClock()

/** Subscribe while the plot is visible and motion is enabled. Returns a stable ref callback. */
export function useVisibleMotion(playing: boolean, tick: (ms: number) => void) {
  const [visible, setVisible] = useState(false)
  const reducedMotion = usePrefersReducedMotion()
  const running = visible && playing && !reducedMotion
  const onTick = useEffectEvent(tick)

  useEffect(() => {
    if (!running) return
    return clock.subscribe('motion', ms => onTick(ms))
  }, [running])

  const [observe] = useState(() => (node: HTMLElement | null) => {
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(node)
    return () => { observer.disconnect(); setVisible(false) }
  })
  return observe
}

export function useSweep(scanning: boolean) {
  const [angle, setAngle] = useState(0)
  const observe = useVisibleMotion(scanning, ms => setAngle(angle => (angle + ms * 0.06) % 360))
  return { angle: scanning ? angle : 45, observe }
}
