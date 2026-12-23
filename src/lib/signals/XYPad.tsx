import { memo, type ComponentProps, type CSSProperties, type PointerEvent } from 'react'
import type { AxisRange, Edit, Owned, Part, Point, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import Glyph from '../internal/Glyph.js'
import { cx, renderPart } from '../internal/part.js'
import { padRange, plotSize, project, unproject } from '../internal/position.js'
import { fine, pixels, setting } from '../internal/range.js'
import { useBindable, useIsomorphicLayoutEffect, useLive } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Grid, { type GridProps } from '../readouts/Grid.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import MovementTrail, { type MovementTrailProps } from '../readouts/MovementTrail.js'
import grip from '../assets/grip.svg'

export type XYPadReading = Readonly<{
  label: string
  value: Point
  xRange: AxisRange
  yRange: AxisRange
  xLabel: string
  yLabel: string
  active: boolean
  disabled: boolean
}>
type AxisLabel = Owned<LabelProps, 'text'>
type Plot = Owned<GridProps, 'display' | 'xRange' | 'yRange' | 'point' | 'size'>
export type XYPadOM = {
  axisLabels?: Part<XYPadReading, { x?: AxisLabel; y?: AxisLabel }>
  grid?: Part<XYPadReading, Plot>
  coordinates?: Part<XYPadReading, Plot>
  trail?: Part<XYPadReading, Owned<MovementTrailProps, 'xRange' | 'yRange' | 'size'>>
  binding?: Part<XYPadReading, BindingProps>
}
type Native = Omit<ComponentProps<'div'>, keyof RootProps | 'children' | 'role' | 'defaultValue'>
export type XYPadProps = Native & RootProps & Regions<XYPadReading> & {
  label: string
  value: Point
  onValueChange?: (value: Point) => void
  xRange?: AxisRange
  yRange?: AxisRange
  xLabel?: string
  yLabel?: string
  /** Double-click, or press Delete, to return here. */
  defaultValue?: Point
  /** Side of the square in whole pixels. */
  size?: number
  disabled?: boolean
  om?: false | XYPadOM
  onCommit?: (value: Point, edit: Edit) => void
}

// Fine drags carry `origin`, the pixel of the plot's corner, along with the pointer.
type Gesture = { initial: Point; pointer?: number; origin?: Point; last?: Point }

const axes = ['x', 'y'] as const
const keys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])
function same(a: Point | undefined, b: Point) {
  return a?.x === b.x && a.y === b.y
}

function XYPad({
  label, value, onValueChange, xRange = padRange, yRange = padRange, xLabel = 'X', yLabel = 'Y',
  defaultValue, size = plotSize, disabled = false, om, onCommit, className, style, above, below, leading, trailing,
  ...native
}: XYPadProps) {
  const [bound, setValue, getValue] = useBindable(value, onValueChange, same)
  const [gesture, setGesture, getGesture] = useLive<Gesture | undefined>(undefined)
  const active = !!gesture && !disabled
  const settle = (point: Point): Point => ({
    x: setting(point.x, xRange.min, xRange.max, xRange.step ?? 1),
    y: setting(point.y, yRange.min, yRange.max, yRange.step ?? 1)
  })
  const current = settle(bound)
  const side = pixels(size, 32)
  const pixel = project(current, xRange, yRange, side)
  const reading: XYPadReading = { label, value: current, xRange, yRange, xLabel, yLabel, active, disabled }
  const parts = om || {}
  const name = native['aria-label'] ?? label

  function finish(originalEvent: Event, cancel = false) {
    const edit = getGesture()
    setGesture(undefined)
    if (!edit) return
    const settled = settle(getValue())
    if (cancel || disabled) setValue(edit.initial)
    else if (!same(edit.initial, settled)) {
      onCommit?.(settled, { originalEvent, source: edit.pointer === undefined ? 'keyboard' : 'pointer' })
    }
  }

  function within(event: PointerEvent<HTMLInputElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left) * side / rect.width,
      y: (event.clientY - rect.top) * side / rect.height
    }
  }

  function drag(event: PointerEvent<HTMLInputElement>) {
    const edit = getGesture()
    if (disabled || !edit || edit.pointer !== event.pointerId) return
    const last = within(event)
    const slip = event.shiftKey ? 1 - fine : 0
    const origin = {
      x: edit.origin!.x + (last.x - edit.last!.x) * slip,
      y: edit.origin!.y + (last.y - edit.last!.y) * slip
    }
    setGesture({ ...edit, origin, last })
    setValue(unproject({ x: last.x - origin.x, y: last.y - origin.y }, xRange, yRange, side))
  }

  function press(event: PointerEvent<HTMLInputElement>) {
    if (disabled || event.button !== 0 || getGesture()) return
    event.preventDefault()
    const input = event.currentTarget
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    const last = within(event)
    setGesture({
      initial: settle(getValue()), pointer: event.pointerId, last,
      origin: event.shiftKey ? { x: last.x - pixel.x, y: last.y - pixel.y } : { x: 0, y: 0 }
    })
    drag(event)
  }

  function restore(originalEvent: Event, source: Edit['source']) {
    if (disabled || !defaultValue || getGesture()) return
    const next = settle(defaultValue)
    if (same(next, settle(getValue()))) return
    setValue(next)
    onCommit?.(next, { originalEvent, source })
  }

  function cancelPointer(event: PointerEvent<HTMLInputElement>) {
    if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent, true)
  }

  useIsomorphicLayoutEffect(() => {
    const edit = getGesture()
    if (!disabled || !edit) return
    setValue(edit.initial)
    setGesture(undefined)
  }, [disabled, getGesture, setGesture, setValue])

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="XYPad" reading={reading}>
      <div {...native} className="tt-XYPad tt--pad" role="group" aria-label={name}
        style={{ '--plot': side + 'px' } as CSSProperties}>
        {renderPart(parts.axisLabels, reading, props =>
          <div className="tt-XYPad" data-part="axisLabels">
            <Label tone="blue" {...props.x} text={xLabel} />
            <Label tone="pink" {...props.y} text={yLabel} />
          </div>)}
        <div className={cx('tt-XYPad', active && 'tt--active', disabled && 'tt--disabled')} data-part="control">
          {renderPart(parts.grid, reading, props =>
            <Grid {...props} display="grid" xRange={xRange} yRange={yRange} point={current} size={side} />)}{' '}
          {renderPart(parts.trail, reading, props =>
            <div className="tt-XYPad" data-part="trail">
              <MovementTrail {...props} size={side} xRange={xRange} yRange={yRange}
                points={same(props.points.at(-1), current) ? props.points : [...props.points, current]}
                om={props.om === false ? false : { points: false, ...props.om }} />
            </div>)}
          <span className="tt-XYPad" data-part="boundary" />
          <span className="tt-XYPad" data-part="point" style={{ left: pixel.x + 'px', top: pixel.y + 'px' }}>
            <span className="tt-XYPad tt--grip"><Glyph src={grip} width={12} height={12} color="var(--tt-blue)" /></span>
          </span>
          {axes.map(axis => {
            const range = axis === 'x' ? xRange : yRange
            return (
              <input key={axis} className="tt-XYPad" type="range" disabled={disabled}
                min={range.min} max={range.max} step={range.step ?? 1}
                aria-label={`${name} ${axis === 'x' ? xLabel : yLabel}`}
                aria-orientation={axis === 'x' ? 'horizontal' : 'vertical'}
                value={current[axis]}
                onChange={event => {
                  if (disabled || getGesture()?.pointer !== undefined) return
                  setValue({ ...settle(getValue()), [axis]: event.currentTarget.valueAsNumber })
                }}
                onPointerDown={press}
                onPointerMove={drag}
                onPointerUp={event => {
                  if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent)
                }}
                onLostPointerCapture={cancelPointer}
                onPointerCancel={cancelPointer}
                onDoubleClick={event => restore(event.nativeEvent, 'pointer')}
                onKeyDown={event => {
                  if (event.key === 'Escape') finish(event.nativeEvent, true)
                  else if (event.key === 'Delete' || event.key === 'Backspace') restore(event.nativeEvent, 'keyboard')
                  else if (keys.has(event.key)) {
                    const edit = getGesture()
                    if (edit?.pointer !== undefined) event.preventDefault()
                    else if (!edit) setGesture({ initial: settle(getValue()) })
                  }
                }}
                onKeyUp={event => {
                  if (keys.has(event.key) && getGesture()?.pointer === undefined) finish(event.nativeEvent)
                }}
                onBlur={event => finish(event.nativeEvent)}
              />
            )
          })}
        </div>
        {renderPart(parts.coordinates, reading, props =>
          <Grid {...props} display="coordinates" xRange={xRange} yRange={yRange} point={current} />)}
        {renderPart(parts.binding, reading, props => <Binding {...props} />)}
      </div>
    </Frame>
  )
}

export default memo(XYPad)
