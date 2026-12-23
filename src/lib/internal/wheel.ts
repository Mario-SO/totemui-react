import { useEffect, useRef, type RefObject } from 'react'
import { useIsomorphicLayoutEffect } from './state.js'

const pixelsPerStep = 30
const settleMs = 250

/** Turn scrolling over a control into whole steps. `onEnd` runs once scrolling pauses. */
export function useWheel(
  control: RefObject<HTMLElement | null>, enabled: boolean,
  onStep: (count: number) => void, onEnd: (event: WheelEvent) => void
) {
  const latest = useRef({ onStep, onEnd })
  useIsomorphicLayoutEffect(() => { latest.current = { onStep, onEnd } })
  useEffect(() => {
    const node = control.current
    if (!node || !enabled) return
    let travel = 0
    let timer: number | undefined
    // React attaches wheel listeners as passive, which cannot keep the page still.
    function wheel(event: WheelEvent) {
      if (event.ctrlKey) return
      event.preventDefault()
      const delta = event.deltaY || event.deltaX
      travel -= event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? delta : delta * pixelsPerStep
      const count = Math.trunc(travel / pixelsPerStep)
      if (count) {
        travel -= count * pixelsPerStep
        latest.current.onStep(count)
      }
      window.clearTimeout(timer)
      timer = window.setTimeout(() => { travel = 0; latest.current.onEnd(event) }, settleMs)
    }
    node.addEventListener('wheel', wheel, { passive: false })
    return () => {
      window.clearTimeout(timer)
      node.removeEventListener('wheel', wheel)
    }
  }, [control, enabled])
}
