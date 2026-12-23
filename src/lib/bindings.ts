import { useEffect, useRef, type RefObject } from 'react'
import { useIsomorphicLayoutEffect } from './internal/state.js'

/**
 * Actions by key or chord: `K`, `Shift+K`, `Mod+S`, `Space`, `ArrowUp`,
 * or by position on the board: `Digit3`, `KeyW`. `Mod` is ⌘ on Apple devices and Ctrl elsewhere.
 */
export type Shortcuts = Readonly<Record<string, (event: KeyboardEvent) => void>>

const names: Record<string, string> = { space: ' ', esc: 'escape', plus: '+', up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright' }
const typed = new Set(['text', 'search', 'url', 'tel', 'email', 'password', 'number', 'date', 'month', 'week', 'time', 'datetime-local'])
const travel = new Set(['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'pageup', 'pagedown', 'home', 'end', 'escape', 'delete', 'backspace'])

function matches(chord: string, event: KeyboardEvent) {
  const parts = chord.toLowerCase().split('+').map(part => part.trim())
  const last = parts.pop()!
  const key = names[last] ?? last
  const physical = key === event.code.toLowerCase()
  if (!physical && key !== event.key.toLowerCase()) return false
  const apple = /mac|iphone|ipad/i.test(navigator.platform)
  const ctrl = parts.includes('ctrl') || (parts.includes('mod') && !apple)
  const meta = parts.includes('meta') || (parts.includes('mod') && apple)
  // `?` and `+` already say that Shift is down on the layouts that need it.
  const shift = parts.includes('shift') || (!physical && key.length === 1 && !/[a-z\d ]/.test(key) && event.shiftKey)
  return event.ctrlKey === ctrl && event.metaKey === meta && event.altKey === parts.includes('alt') && event.shiftKey === shift
}

/** Whether the focused control has its own use for a plain key. */
function taken(event: KeyboardEvent) {
  const target = event.composedPath()[0]
  if (!(target instanceof HTMLElement)) return false
  const key = event.key.toLowerCase()
  if (target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true
  if (target instanceof HTMLInputElement && typed.has(target.type)) return true
  if (key === ' ' || key === 'enter') return target.matches('button, a[href], input, summary, [role="button"], [role="switch"]')
  return travel.has(key) && target.matches('input, [role="slider"], [role="radio"], [data-part="cell"]')
}

/**
 * Run actions from the keyboard: over the whole page, or only while focus is inside `target`.
 * Plain keys never fire while someone types, and a focused control keeps the keys it uses.
 */
export function useBindings(shortcuts: Shortcuts, target?: RefObject<HTMLElement | null>) {
  const latest = useRef(shortcuts)
  useIsomorphicLayoutEffect(() => { latest.current = shortcuts })
  useEffect(() => {
    function press(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing) return
      if (target && !target.current?.contains(event.target as Node)) return
      const chord = Object.keys(latest.current).find(chord => matches(chord, event))
      if (chord === undefined) return
      if (!event.metaKey && !event.ctrlKey && taken(event)) return
      event.preventDefault()
      latest.current[chord](event)
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [target])
}
