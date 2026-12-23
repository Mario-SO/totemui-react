import { memo, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { pixels } from '../internal/range.js'
import { useIsomorphicLayoutEffect, useLive } from '../internal/state.js'

export type NoteEdit = Readonly<{
  source: 'keyboard' | 'pointer'
  /** From 0 to 1. Lower on a key is harder. */
  velocity: number
}>
export type PianoReading = Readonly<{
  from: number
  to: number
  /** Notes now down, lowest first. */
  notes: readonly number[]
  disabled: boolean
}>
export type PianoOM = { names?: boolean | 'octaves' }
export type PianoProps = RootProps & Regions<PianoReading> & {
  label: string
  /** First and last notes as MIDI numbers, where 60 is C4. A black key at an end brings in its neighbor. */
  from?: number
  to?: number
  /** Notes held somewhere else, such as a MIDI input or a sequence. */
  active?: readonly number[]
  onNoteOn?: (note: number, edit: NoteEdit) => void
  /** Also fires if the piano is disabled or removed while a note is down. */
  onNoteOff?: (note: number) => void
  /** White key size in whole pixels, including its 1 px gap. */
  cell?: number
  height?: number
  disabled?: boolean
  om?: false | PianoOM
}

const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const isBlack = (note: number) => names[note % 12].length > 1
const nameOf = (note: number) => names[note % 12] + (Math.floor(note / 12) - 1)
const silent: readonly number[] = []

function Piano({
  label, from = 60, to = 76, active = silent, onNoteOn, onNoteOff, cell = 18, height = 72, disabled = false, om, ...rest
}: PianoProps) {
  if (!(Number.isInteger(from) && Number.isInteger(to) && from >= 0 && to <= 127 && from < to)) {
    throw new RangeError('Piano requires whole MIDI notes from 0 to 127 with from < to')
  }
  const first = isBlack(from) ? from - 1 : from
  const last = isBlack(to) ? to + 1 : to
  const notes = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  // Every finger and the keyboard hold at most one note each.
  const [held, setHeld, getHeld] = useLive<ReadonlyMap<number | 'key', number>>(new Map())
  const [home, setHome] = useState(first)
  const keys = useRef<HTMLDivElement>(null)
  const side = pixels(cell, 8)
  const down = new Set([...active, ...held.values()])
  const reading: PianoReading = { from: first, to: last, notes: [...down].sort((a, b) => a - b), disabled }
  const stop = home >= first && home <= last ? home : first

  const latest = useRef({ onNoteOn, onNoteOff })
  useIsomorphicLayoutEffect(() => { latest.current = { onNoteOn, onNoteOff } })

  function hold(owner: number | 'key', note: number | undefined, edit?: NoteEdit) {
    const before = getHeld()
    if (before.get(owner) === note) return
    const after = new Map(before)
    if (note === undefined) after.delete(owner)
    else after.set(owner, note)
    setHeld(after)
    const was = new Set(before.values()), is = new Set(after.values())
    for (const n of was) if (!is.has(n)) latest.current.onNoteOff?.(n)
    for (const n of is) if (!was.has(n)) latest.current.onNoteOn?.(n, edit!)
  }

  function release() {
    const sounding = new Set(getHeld().values())
    if (!sounding.size) return
    setHeld(new Map())
    for (const note of sounding) latest.current.onNoteOff?.(note)
  }
  useEffect(() => { if (disabled) release() }, [disabled])
  useEffect(() => {
    // A window that loses focus never hears the key come up.
    window.addEventListener('blur', release)
    return () => { window.removeEventListener('blur', release); release() }
  }, [])

  function touch(event: PointerEvent) {
    const key = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-note]')
    if (!key || !keys.current?.contains(key)) { hold(event.pointerId, undefined); return }
    const box = key.getBoundingClientRect()
    const depth = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height))
    const note = Number(key.dataset.note)
    setHome(note)
    hold(event.pointerId, note, { source: 'pointer', velocity: Math.round((.3 + .7 * depth) * 100) / 100 })
  }

  function press(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    touch(event)
    keys.current?.querySelector<HTMLElement>(`[data-note="${getHeld().get(event.pointerId)}"]`)?.focus({ preventScroll: true })
  }

  function key(event: KeyboardEvent, note: number) {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return
    const next = { ArrowRight: note + 1, ArrowLeft: note - 1, ArrowUp: note + 12, ArrowDown: note - 12, Home: first, End: last }[event.key]
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      if (!event.repeat) hold('key', note, { source: 'keyboard', velocity: .8 })
    } else if (next !== undefined) {
      event.preventDefault()
      if (next < first || next > last) return
      setHome(next)
      keys.current?.querySelector<HTMLElement>(`[data-note="${next}"]`)?.focus()
    }
  }

  let white = 0
  return (
    <Frame {...rest} family="Piano" reading={reading}>
      <div ref={keys} className={cx('tt-Piano tt--piano', disabled && 'tt--disabled')} role="group" aria-label={label}
        style={{ '--cell': side + 'px', '--tall': pixels(height, 24) + 'px', width: notes.filter(n => !isBlack(n)).length * side } as CSSProperties}
        onPointerDown={press}
        onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) touch(event) }}
        onPointerUp={event => hold(event.pointerId, undefined)}
        onLostPointerCapture={event => hold(event.pointerId, undefined)}>
        {notes.map(note => {
          const black = isBlack(note)
          const left = black ? white * side - Math.round(side * .3) - 1 : white++ * side
          const named = om && (om.names === true ? !black : om.names === 'octaves' && note % 12 === 0)
          return (
            <button key={note} type="button" className={cx('tt-Piano', black && 'tt--black', down.has(note) && 'tt--active')}
              data-part="key" data-note={note} style={{ left }} aria-label={nameOf(note)} aria-pressed={down.has(note)}
              tabIndex={note === stop ? 0 : -1} disabled={disabled}
              onKeyDown={event => key(event, note)}
              onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); hold('key', undefined) } }}
              onBlur={() => hold('key', undefined)}>
              {named && <span className="tt-Piano" data-part="name" aria-hidden="true">{om.names === 'octaves' ? nameOf(note) : names[note % 12]}</span>}
            </button>
          )
        })}
      </div>
    </Frame>
  )
}

export default memo(Piano)
