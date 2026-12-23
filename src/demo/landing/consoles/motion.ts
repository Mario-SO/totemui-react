import { useSyncExternalStore, type KeyboardEvent } from 'react'
import { useLive } from '../../../lib/internal/state.js'
import { useVisibleMotion } from '../../motion.js'

/** Tick on the shared motion clock while the console is on screen, unless motion is reduced. */
export function useConsoleMotion(running: boolean, tick: (seconds: number) => void) {
  return useVisibleMotion(running, ms => tick(ms / 1000))
}

/**
 * One immutable state object per console. `edit` merges a change and `get` reads it back
 * at once, so a tick never works from a stale render.
 */
export function useConsoleState<T extends object>(
  initial: T
): [state: T, edit: (change: Partial<T>) => void, get: () => T] {
  const [state, set, get] = useLive(initial)
  return [state, change => set({ ...get(), ...change }), get]
}

/** Repeatable noise in 0…1 for a bin and frame. */
export function noise(a: number, b = 0) {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/** Console shortcuts, live while focus is inside the console, unless the key belongs to a text field or carries modifiers. */
export function consoleKeys(keys: readonly { key: string }[], run: (index: number) => void) {
  return (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.metaKey || event.altKey || event.ctrlKey ||
        event.nativeEvent.isComposing || event.target instanceof HTMLInputElement) return
    const index = keys.findIndex(({ key }) => key === event.key.toUpperCase())
    if (index < 0) return
    event.preventDefault()
    run(index)
  }
}

export function useMediaQuery(query: string) {
  return useSyncExternalStore(notify => {
    const media = matchMedia(query)
    media.addEventListener('change', notify)
    return () => media.removeEventListener('change', notify)
  }, () => matchMedia(query).matches)
}
