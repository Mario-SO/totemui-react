import { memo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Edit, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { fine, pixels } from '../internal/range.js'
import { useBindable, useIsomorphicLayoutEffect, useLive } from '../internal/state.js'
import Label from '../readouts/Label.js'
import Value from '../readouts/Value.js'

/** Attack, decay and release in seconds. Sustain is a level from 0 to 1. */
export type EnvelopeShape = Readonly<{ attack: number; decay: number; sustain: number; release: number }>
export type EnvelopeReading = Readonly<{ value: EnvelopeShape; span: number; active: boolean; disabled: boolean }>
export type EnvelopeOM = { values?: boolean; fill?: boolean }
export type EnvelopeProps = RootProps & Regions<EnvelopeReading> & {
  label: string
  value: EnvelopeShape
  onValueChange?: (value: EnvelopeShape) => void
  /** Once per drag or key press. */
  onCommit?: (value: EnvelopeShape, edit: Edit) => void
  /** The longest attack, decay or release, in seconds. */
  span?: number
  /** Plot size in whole pixels. */
  width?: number
  height?: number
  disabled?: boolean
  om?: false | EnvelopeOM
}
type Stage = keyof EnvelopeShape
type Handle = 'attack' | 'decay' | 'release'
type Drag = { pointer: number; handle: Handle; x: number; y: number; at: { x: number; y: number }; initial: EnvelopeShape }

const stages: readonly Stage[] = ['attack', 'decay', 'sustain', 'release']
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const same = (a: EnvelopeShape, b: EnvelopeShape) => a === b || stages.every(stage => a[stage] === b[stage])
const seconds = (n: number) => n < 1 ? Math.round(n * 1000) + ' ms' : Number(n.toFixed(2)) + ' s'

function Envelope({
  label, value, onValueChange, onCommit, span = 2, width = 200, height = 72, disabled = false, om, ...rest
}: EnvelopeProps) {
  if (!(span > 0 && Number.isFinite(span))) throw new RangeError('Envelope requires a positive span')
  const [shape, setShape, getShape] = useBindable(value, onValueChange, same)
  const [drag, setDrag, getDrag] = useLive<Drag | undefined>(undefined)
  const [focused, setFocused] = useState<Stage>()
  const plot = useRef<HTMLDivElement>(null)
  const across = pixels(width, 80), tall = pixels(height, 32)
  // Handles stay whole inside the plot. Each stage has a quarter of it, and sustain holds the third.
  const edge = 5
  const quarter = Math.floor((across - 2 * edge) / 4)
  const drop = tall - 2 * edge
  // Squared travel, so the short times that matter most get the most room.
  const travel = (time: number) => Math.sqrt(clamp(time / span))
  const time = (place: number) => Math.round(clamp(place) ** 2 * span * 1000) / 1000

  const left = edge, top = edge, floor = edge + drop
  const a = left + Math.round(travel(shape.attack) * quarter)
  const d = a + Math.round(travel(shape.decay) * quarter)
  const level = floor - Math.round(clamp(shape.sustain) * drop)
  const hold = d + (across - 2 * edge - 3 * quarter)
  const r = hold + Math.round(travel(shape.release) * quarter)
  const places: Record<Handle, { x: number; y: number }> = {
    attack: { x: a, y: top }, decay: { x: d, y: level }, release: { x: r, y: floor }
  }
  const line = `M${left} ${floor}L${a} ${top}L${d} ${level}H${hold}L${r} ${floor}`
  const reading: EnvelopeReading = { value: shape, span, active: !!drag, disabled }

  function finish(originalEvent: Event, cancel = false) {
    const edit = getDrag()
    if (!edit) return
    setDrag(undefined)
    if (plot.current?.hasPointerCapture(edit.pointer)) plot.current.releasePointerCapture(edit.pointer)
    if (cancel) setShape(edit.initial)
    else if (!same(edit.initial, getShape())) onCommit?.(getShape(), { source: 'pointer', originalEvent })
  }
  useIsomorphicLayoutEffect(() => {
    const edit = getDrag()
    if (disabled && edit) { setDrag(undefined); setShape(edit.initial) }
  }, [disabled])

  function press(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || getDrag()) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) * across / box.width, y = (event.clientY - box.top) * tall / box.height
    const distance = (handle: Handle) => Math.hypot(places[handle].x - x, places[handle].y - y)
    // On a tie, such as a zero attack, the later handle can still move away.
    const handle = (['release', 'decay', 'attack'] as const).reduce((best, next) => distance(next) < distance(best) ? next : best)
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.querySelector<HTMLInputElement>(`[data-stage="${handle}"]`)?.focus({ preventScroll: true })
    setDrag({
      pointer: event.pointerId, handle, x: event.clientX, y: event.clientY, initial: getShape(),
      at: { x: travel(shape[handle]), y: shape.sustain }
    })
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const edit = getDrag()
    if (edit?.pointer !== event.pointerId) return
    const box = event.currentTarget.getBoundingClientRect()
    const rate = event.shiftKey ? fine : 1
    const at = {
      x: edit.at.x + (event.clientX - edit.x) * across / box.width / quarter * rate,
      y: edit.at.y - (event.clientY - edit.y) * tall / box.height / drop * rate
    }
    setDrag({ ...edit, x: event.clientX, y: event.clientY, at })
    setShape({
      ...getShape(), [edit.handle]: time(at.x),
      ...edit.handle === 'decay' && { sustain: Math.round(clamp(at.y) * 100) / 100 }
    })
  }

  return (
    <Frame {...rest} family="Envelope" reading={reading}>
      <div className={cx('tt-Envelope tt--envelope', disabled && 'tt--disabled')} role="group" aria-label={label}>
        <div ref={plot} className={cx('tt-Envelope', drag && 'tt--active')} data-part="control" style={{ width: across, height: tall }}
          onPointerDown={press} onPointerMove={move}
          onPointerUp={event => { if (getDrag()?.pointer === event.pointerId) finish(event.nativeEvent) }}
          onPointerCancel={event => finish(event.nativeEvent, true)}
          onLostPointerCapture={event => finish(event.nativeEvent, true)}
          onKeyDown={(event: KeyboardEvent) => { if (event.key === 'Escape' && getDrag()) finish(event.nativeEvent, true) }}>
          <svg className="tt-Envelope" width={across} height={tall} aria-hidden="true" shapeRendering="crispEdges">
            {!(om === false || om?.fill === false) &&
              <path className="tt-Envelope" data-part="fill" d={line + 'Z'} />}
            <path className="tt-Envelope" data-part="guides" d={`M${a}.5 ${top}V${floor}M${d}.5 ${level}V${floor}M${hold}.5 ${level}V${floor}`} />
            <path className="tt-Envelope" data-part="line" d={line} />
          </svg>
          {(Object.keys(places) as Handle[]).map(handle =>
            <span key={handle} data-part="handle" aria-hidden="true"
              className={cx('tt-Envelope', (drag?.handle === handle || focused === handle || (handle === 'decay' && focused === 'sustain')) && 'tt--held')}
              style={{ left: places[handle].x, top: places[handle].y }} />)}
          {stages.map(stage => {
            const { x, y } = stage === 'sustain' ? places.decay : places[stage]
            return (
              // Percent of travel, so every key press moves the handle the same distance.
              <input key={stage} type="range" className="tt-Envelope" data-stage={stage} min={0} max={100} step={1} disabled={disabled}
                aria-label={`${label} ${stage}`} style={{ left: x, top: y }}
                value={Math.round((stage === 'sustain' ? shape.sustain : travel(shape[stage])) * 100)}
                aria-valuetext={stage === 'sustain' ? Math.round(shape.sustain * 100) + '%' : seconds(shape[stage])}
                onFocus={() => setFocused(stage)} onBlur={() => setFocused(undefined)}
                onChange={event => {
                  const place = Number(event.currentTarget.value) / 100
                  setShape({ ...getShape(), [stage]: stage === 'sustain' ? place : time(place) })
                  onCommit?.(getShape(), { source: 'keyboard', originalEvent: event.nativeEvent })
                }} />
            )
          })}
        </div>
        {om && om.values &&
          <div className="tt-Envelope" data-part="values" aria-hidden="true">
            {stages.map(stage =>
              <span key={stage} className="tt-Envelope">
                <Label text={stage[0].toUpperCase()} tone="muted" />
                <Value treatment="plain" value={stage === 'sustain' ? Math.round(shape.sustain * 100) + '%' : seconds(shape[stage]).toUpperCase()} />
              </span>)}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(Envelope)
