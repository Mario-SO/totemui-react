import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type Ref, type RefObject } from 'react'
import { flushSync } from 'react-dom'

export const useIsomorphicLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect

/** State with a synchronous getter, for gestures that read back a value in the event that wrote it. */
export function useLive<T>(initial: T): [value: T, set: (next: T) => void, get: () => T] {
  const [value, setValue] = useState<T>(initial)
  const ref = useRef(value)
  const [api] = useState(() => ({
    set(next: T) { ref.current = next; setValue(() => next) },
    get() { return ref.current }
  }))
  return [value, api.set, api.get]
}

/**
 * A two-way prop. With `onChange` the caller owns the value; without it the component keeps
 * its own copy, which follows the prop whenever the prop changes. Pass `same` for object values,
 * so that an inline literal does not count as a change on every parent render.
 */
export function useBindable<T>(
  prop: T, onChange: ((next: T) => void) | undefined, same: (a: T, b: T) => boolean = Object.is
): [value: T, set: (next: T) => void, get: () => T] {
  const [own, setOwn] = useState(prop)
  const [seen, setSeen] = useState(prop)
  const [, refresh] = useState(0)
  let local = own
  if (!same(seen, prop)) {
    setSeen(prop)
    setOwn(prop)
    local = prop
  }
  const value = onChange ? prop : local
  const latest = useRef({ value, onChange, same })
  useIsomorphicLayoutEffect(() => { latest.current = { value, onChange, same } })

  const [api] = useState(() => ({
    set(next: T) {
      const { value, onChange, same } = latest.current
      if (same(value, next)) return
      latest.current = { value: next, onChange, same }
      if (onChange) {
        onChange(next)
        // Render even if the caller rejects the value, so `latest` returns to the prop.
        refresh(n => n + 1)
      } else setOwn(() => next)
    },
    get() { return latest.current.value }
  }))
  return [value, api.set, api.get]
}

/** Attach an internal ref along with the caller's. */
export function useMergedRef<T>(own: RefObject<T | null>, outer: Ref<T> | undefined) {
  return useCallback((node: T | null) => {
    own.current = node
    const cleanup = typeof outer === 'function' ? outer(node) : undefined
    if (outer && typeof outer === 'object') outer.current = node
    return () => {
      own.current = null
      if (typeof cleanup === 'function') cleanup()
      else if (typeof outer === 'function') outer(null)
      else if (outer) outer.current = null
    }
  }, [own, outer])
}

/** Run after a parent form resets, as native controls do. */
export function useFormReset(control: RefObject<HTMLInputElement | HTMLSelectElement | null>, onReset: () => void) {
  const latest = useRef(onReset)
  useIsomorphicLayoutEffect(() => { latest.current = onReset })
  useEffect(() => {
    function reset(event: Event) {
      if (event.target !== control.current?.form) return
      // The browser applies its own defaults after dispatch. Render at once: until then the
      // control shows React's `value` attribute, which is the last setting and not the initial one.
      queueMicrotask(() => { if (!event.defaultPrevented) flushSync(latest.current) })
    }
    document.addEventListener('reset', reset)
    return () => document.removeEventListener('reset', reset)
  }, [control])
}

const query = '(prefers-reduced-motion: reduce)'
function subscribeMotion(notify: () => void) {
  const media = matchMedia(query)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => matchMedia(query).matches, () => false)
}

/** Tick at 15 fps while `running`, but only when the plot is on screen and the page is visible. */
export function useSteps(plot: RefObject<Element | null>, running: boolean, tick: () => void) {
  const latest = useRef(tick)
  useIsomorphicLayoutEffect(() => { latest.current = tick })
  useEffect(() => {
    if (!running || !plot.current) return
    let visible = false
    let clock: number | undefined
    function update() {
      window.clearInterval(clock)
      if (visible && !document.hidden) clock = window.setInterval(() => latest.current(), 1000 / 15)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    observer.observe(plot.current)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(clock)
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [plot, running])
}
