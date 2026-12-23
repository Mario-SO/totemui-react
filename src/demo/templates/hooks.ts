import { useCallback, useEffect, useEffectEvent, useState } from 'react'
import { createClock } from 'totemui-react'

const clock = createClock(15)

/** Run a simulation while `running`, unless the reader asked for less motion. */
export function useTicker(running: boolean, tick: (seconds: number) => void) {
  const onTick = useEffectEvent(tick)
  useEffect(() => {
    if (!running || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    return clock.subscribe('motion', ms => onTick(ms / 1000))
  }, [running])
}

/** The width of an element in whole pixels, for the plots that take one. */
export function useWidth(initial: number): [ref: (node: HTMLElement | null) => (() => void) | undefined, width: number] {
  const [width, setWidth] = useState(initial)
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}
