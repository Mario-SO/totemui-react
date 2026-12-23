import { memo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { Edit, Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { pixels } from '../internal/range.js'
import { useBindable, useIsomorphicLayoutEffect, useLive } from '../internal/state.js'
import Label from '../readouts/Label.js'
import StateLamp from '../readouts/StateLamp.js'

export type StepTrack = Readonly<{
  id: string
  label: string
  /** Spoken name, when the label is an abbreviation. */
  name?: string
  tone?: Tone
}>
/** One row per track and one column per step. */
export type StepPattern = readonly (readonly boolean[])[]
export type StepGridReading = Readonly<{
  tracks: readonly StepTrack[]
  value: StepPattern
  step?: number
  active: boolean
  disabled: boolean
}>
export type StepGridOM = { labels?: boolean; lamps?: boolean; playhead?: boolean }
export type StepGridProps = RootProps & Regions<StepGridReading> & {
  label: string
  tracks: readonly StepTrack[]
  value: StepPattern
  onValueChange?: (value: StepPattern) => void
  /** Once per press or painted stroke. */
  onCommit?: (value: StepPattern, edit: Edit) => void
  /** The step now playing, counted from zero. */
  step?: number
  /** Steps in a beat. The first of each is brighter. */
  group?: number
  /** Side of a cell in whole pixels, including its 1 px gap. */
  cell?: number
  disabled?: boolean
  om?: false | StepGridOM
}
type Cell = { row: number; column: number }
type Stroke = { pointer: number; on: boolean; initial: StepPattern; last: Cell }

function same(a: StepPattern, b: StepPattern) {
  return a === b || (a.length === b.length && a.every((row, i) =>
    row.length === b[i].length && row.every((on, j) => on === b[i][j])))
}

function paint(pattern: StepPattern, from: Cell, to: Cell, on: boolean) {
  const next = pattern.map(row => [...row])
  const count = Math.max(Math.abs(to.row - from.row), Math.abs(to.column - from.column), 1)
  // A fast drag skips cells between events.
  for (let i = 0; i <= count; i++) {
    next[Math.round(from.row + (to.row - from.row) * i / count)][
      Math.round(from.column + (to.column - from.column) * i / count)] = on
  }
  return next
}

function StepGrid({
  label, tracks, value, onValueChange, onCommit, step, group = 4, cell = 16, disabled = false, om = {}, ...rest
}: StepGridProps) {
  const [pattern, setPattern, getPattern] = useBindable(value, onValueChange, same)
  const [stroke, setStroke, getStroke] = useLive<Stroke | undefined>(undefined)
  const [home, setHome] = useState<Cell>({ row: 0, column: 0 })
  const cells = useRef<HTMLDivElement>(null)
  const side = pixels(cell, 8)
  const columns = pattern[0]?.length ?? 0
  if (pattern.length !== tracks.length || pattern.some(row => row.length !== columns)) {
    throw new RangeError('StepGrid requires one row per track, all the same length')
  }
  const reading: StepGridReading = { tracks, value: pattern, step, active: !!stroke, disabled }
  const labels = om && om.labels !== false
  const tab = { row: Math.min(home.row, tracks.length - 1), column: Math.min(home.column, columns - 1) }
  const playing = step !== undefined && step >= 0 && step < columns

  function finish(originalEvent: Event, cancel = false) {
    const edit = getStroke()
    if (!edit) return
    setStroke(undefined)
    const root = cells.current
    if (root?.hasPointerCapture(edit.pointer)) root.releasePointerCapture(edit.pointer)
    if (cancel) setPattern(edit.initial)
    else if (!same(edit.initial, getPattern())) onCommit?.(getPattern(), { originalEvent, source: 'pointer' })
  }

  useIsomorphicLayoutEffect(() => {
    if (!disabled) return
    const edit = getStroke()
    if (edit) { setStroke(undefined); setPattern(edit.initial) }
  }, [disabled])

  function cellAt(event: PointerEvent): Cell {
    const box = cells.current!.getBoundingClientRect()
    const clamp = (n: number, count: number) => Math.max(0, Math.min(count - 1, Math.floor(n * count)))
    return {
      row: clamp((event.clientY - box.top) / box.height, tracks.length),
      column: clamp((event.clientX - box.left) / box.width, columns)
    }
  }

  function press(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || getStroke()) return
    const at = cellAt(event)
    const on = !getPattern()[at.row][at.column]
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setStroke({ pointer: event.pointerId, on, initial: getPattern(), last: at })
    setHome(at)
    focus(at)
    setPattern(paint(getPattern(), at, at, on))
  }

  function drag(event: PointerEvent) {
    const edit = getStroke()
    if (edit?.pointer !== event.pointerId) return
    const at = cellAt(event)
    if (at.row === edit.last.row && at.column === edit.last.column) return
    setPattern(paint(getPattern(), edit.last, at, edit.on))
    setStroke({ ...edit, last: at })
  }

  function focus({ row, column }: Cell) {
    const button = cells.current?.children[row]?.children[column]
    if (button instanceof HTMLElement) button.focus({ preventScroll: true })
  }

  function key(event: KeyboardEvent) {
    if (event.key === 'Escape') { finish(event.nativeEvent, true); return }
    if (event.metaKey || event.ctrlKey || event.altKey) return
    let { row, column } = tab
    switch (event.key) {
      case 'ArrowLeft': column--; break
      case 'ArrowRight': column++; break
      case 'ArrowUp': row--; break
      case 'ArrowDown': row++; break
      case 'Home': column = 0; break
      case 'End': column = columns - 1; break
      default: return
    }
    event.preventDefault()
    const next = {
      row: Math.max(0, Math.min(tracks.length - 1, row)), column: Math.max(0, Math.min(columns - 1, column))
    }
    setHome(next)
    focus(next)
    document.activeElement?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  // The pointer paints on press. This hears the keyboard and assistive technology.
  function toggle(at: Cell, event: Event) {
    if (disabled || getStroke()) return
    const next = paint(getPattern(), at, at, !getPattern()[at.row][at.column])
    setHome(at)
    setPattern(next)
    if (same(getPattern(), next)) onCommit?.(next, { originalEvent: event, source: 'keyboard' })
  }

  return (
    <Frame {...rest} family="StepGrid" reading={reading}>
      <div className={cx('tt-StepGrid tt--board', disabled && 'tt--disabled')} role="group" aria-label={label}
        style={{ '--cell': side + 'px', '--steps': columns } as CSSProperties}>
        {labels &&
          <div className="tt-StepGrid" data-part="labels" aria-hidden="true">
            {tracks.map(track =>
              <span key={track.id} className="tt-StepGrid tt--name"><Label text={track.label} tone="muted" /></span>)}
          </div>}
        <div className="tt-StepGrid tt--plot">
          <div ref={cells} className="tt-StepGrid" data-part="cells"
            onPointerDown={press} onPointerMove={drag}
            onPointerUp={event => { if (getStroke()?.pointer === event.pointerId) finish(event.nativeEvent) }}
            onPointerCancel={event => finish(event.nativeEvent, true)}
            onLostPointerCapture={event => finish(event.nativeEvent, true)}
            onKeyDown={key}>
            {tracks.map((track, row) =>
              <div key={track.id} className="tt-StepGrid tt--steps" style={{ '--on': `var(--tt-${track.tone ?? 'paper'})` } as CSSProperties}>
                {pattern[row].map((on, column) =>
                  <button key={column} type="button" data-part="cell" disabled={disabled}
                    className={cx('tt-StepGrid', column % group === 0 && 'tt--beat', column === step && 'tt--now')}
                    tabIndex={row === tab.row && column === tab.column ? 0 : -1}
                    aria-label={`${track.name ?? track.label} step ${column + 1}`} aria-pressed={on}
                    onClick={event => { if (event.detail === 0) toggle({ row, column }, event.nativeEvent) }} />)}
              </div>)}
          </div>
          {om && om.playhead && playing &&
            <span className="tt-StepGrid" data-part="playhead" aria-hidden="true"
              style={{ left: `calc(${step} * var(--cell) + (var(--cell) - 1px) / 2)` }} />}
          {om && om.lamps &&
            <div className="tt-StepGrid" data-part="lamps" aria-hidden="true">
              {Array.from({ length: columns }, (_, i) =>
                <span key={i} className="tt-StepGrid"><StateLamp state={i === step ? 'on' : 'off'} om={false} /></span>)}
            </div>}
        </div>
      </div>
    </Frame>
  )
}

export default memo(StepGrid)
