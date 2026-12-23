import { memo, useRef, type ComponentProps, type CSSProperties, type PointerEvent } from 'react'
import type { Edit, Interval, Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import { pixels, setting } from '../internal/range.js'
import { useBindable, useIsomorphicLayoutEffect, useLive } from '../internal/state.js'
import { durationText, timePixel } from '../internal/timeline.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label, { type LabelProps } from '../readouts/Label.js'
import Scale, { type ScaleProps } from '../readouts/Scale.js'
import Sparkline, { type SparklineProps } from '../readouts/Sparkline.js'
import Value, { type ValueProps } from '../readouts/Value.js'

export type RangeSelectorReading = Readonly<{
  label: string
  value: Interval
  min: number
  max: number
  step: number
  minSpan: number
  span: number
  active: boolean
  disabled: boolean
}>
type Caption = Owned<ValueProps, 'value'>
export type RangeSelectorOM = {
  label?: Part<RangeSelectorReading, Owned<LabelProps, 'text'>>
  endpoints?: Part<RangeSelectorReading, { start?: Caption; end?: Caption }>
  span?: Part<RangeSelectorReading, Caption>
  scale?: Part<RangeSelectorReading, Owned<ScaleProps, 'min' | 'max' | 'orientation'>>
  distribution?: Part<RangeSelectorReading, SparklineProps>
  binding?: Part<RangeSelectorReading, BindingProps>
}
type Native = Omit<ComponentProps<'div'>, keyof RootProps | 'children' | 'role'>
export type RangeSelectorProps = Native & RootProps & Regions<RangeSelectorReading> & {
  label: string
  value: Interval
  onValueChange?: (value: Interval) => void
  min?: number
  max?: number
  step?: number
  minSpan?: number
  /** Travel in whole pixels. */
  length?: number
  disabled?: boolean
  om?: false | RangeSelectorOM
  onCommit?: (value: Interval, edit: Edit) => void
}

type Thumb = 0 | 1
type Gesture = { initial: Interval; thumb: Thumb; pointer?: number; coincident?: boolean }

const thumbs = [0, 1] as const
const keys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])
function timestamp(value: string | number) {
  return (Number(value) < 0 ? '-' : '') + durationText(Number(value))
}
function same(a: Interval, b: Interval) {
  return a[0] === b[0] && a[1] === b[1]
}

function RangeSelector({
  label, value, onValueChange, min = 0, max = 100, step = 1, minSpan = 0, length = 181,
  disabled = false, om, onCommit, className, style, above, below, leading, trailing,
  ...native
}: RangeSelectorProps) {
  if (!(minSpan >= 0 && minSpan <= max - min)) throw new RangeError('Expected 0 ≤ minSpan ≤ max - min')
  const [bound, setValue, getValue] = useBindable(value, onValueChange, same)
  const [gesture, setGesture, getGesture] = useLive<Gesture | undefined>(undefined)
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const gap = Math.ceil(Number((minSpan / step).toPrecision(15))) * step
  const snap = (n: number) => setting(n, min, max, step)
  const settle = (interval: Interval): Interval => {
    const start = Math.min(snap(interval[0]), snap(max - gap))
    return [start, Math.max(snap(interval[1]), snap(start + gap))]
  }
  const current = settle(bound)
  const [start, end] = current
  const span = Number((end - start).toPrecision(15))
  const active = !!gesture && !disabled
  const reading: RangeSelectorReading = {
    label, value: current, min, max, step, minSpan, span, active, disabled
  }
  const parts = om || {}
  const travel = pixels(length, 24)
  const pixel = (n: number) => timePixel(n, [min, max], travel)
  const name = native['aria-label'] ?? label

  function change(thumb: Thumb, next: number) {
    if (disabled) return
    const [start, end] = settle(getValue())
    setValue(thumb === 0 ? [Math.min(snap(next), snap(end - gap)), end]
      : [start, Math.max(snap(next), snap(start + gap))])
  }

  function finish(originalEvent: Event, cancel = false) {
    const edit = getGesture()
    setGesture(undefined)
    if (!edit) return
    const settled = settle(getValue())
    if (cancel || disabled) setValue(edit.initial)
    else if (!same(settled, edit.initial)) {
      onCommit?.(settled, { originalEvent, source: edit.pointer === undefined ? 'keyboard' : 'pointer' })
    }
  }

  function position(event: PointerEvent<HTMLInputElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return min + ((event.clientX - rect.left) * travel / rect.width - 0.5) / (travel - 1) * (max - min)
  }

  function press(event: PointerEvent<HTMLInputElement>) {
    if (disabled || event.button !== 0 || getGesture()) return
    event.preventDefault()
    const next = position(event)
    const initial = settle(getValue())
    const [start, end] = initial
    const thumb = next <= (start + end) / 2 ? 0 : 1
    const input = inputs.current[thumb]
    input?.focus({ preventScroll: true })
    input?.setPointerCapture(event.pointerId)
    setGesture({ initial, thumb, pointer: event.pointerId, coincident: start === end && snap(next) === start })
    change(thumb, next)
  }

  function drag(event: PointerEvent<HTMLInputElement>) {
    const edit = getGesture()
    if (edit?.pointer !== event.pointerId) return
    const next = position(event)
    let { thumb } = edit
    // When both handles coincide, the first movement chooses the handle.
    if (edit.coincident) {
      const [start] = settle(getValue())
      if (snap(next) === start) return
      thumb = next < start ? 0 : 1
      setGesture({ ...edit, thumb, coincident: false })
      inputs.current[thumb]?.focus({ preventScroll: true })
    }
    change(thumb, next)
  }

  useIsomorphicLayoutEffect(() => {
    const edit = getGesture()
    if (!disabled || !edit) return
    setValue(edit.initial)
    setGesture(undefined)
  }, [disabled, getGesture, setGesture, setValue])

  return (
    <Frame className={className} style={style} above={above} below={below} leading={leading} trailing={trailing}
      family="RangeSelector" reading={reading}>
      <div {...native} className="tt-RangeSelector tt--range" role="group" aria-label={name}
        style={{ '--rail': travel + 'px' } as CSSProperties}>
        {renderPart(parts.label, reading, props => <Label {...props} text={label} />)}
        {renderPart(parts.span, reading, props => <Value om={{ prefix: 'SPAN', unit: 's' }} {...props} value={span} />)}
        <div className="tt-RangeSelector tt--track">
          <div className={cx('tt-RangeSelector', active && 'tt--active', disabled && 'tt--disabled')} data-part="control"
            style={{ '--start': pixel(start) + 'px', '--end': pixel(end) + 'px' } as CSSProperties}>
            {thumbs.map(thumb => (
              <input key={thumb} className="tt-RangeSelector" type="range"
                ref={node => { inputs.current[thumb] = node }} disabled={disabled} step={step}
                min={thumb === 0 ? min : snap(start + gap)}
                max={thumb === 0 ? snap(end - gap) : max}
                aria-label={`${name} ${thumb === 0 ? 'start' : 'end'}`}
                value={current[thumb]}
                onChange={event => change(thumb, event.currentTarget.valueAsNumber)}
                onPointerDown={press}
                onPointerMove={drag}
                onPointerUp={event => {
                  if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent)
                }}
                onLostPointerCapture={event => {
                  if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent, true)
                }}
                onPointerCancel={event => {
                  if (getGesture()?.pointer === event.pointerId) finish(event.nativeEvent, true)
                }}
                onKeyDown={event => {
                  if (event.key === 'Escape') finish(event.nativeEvent, true)
                  else if (keys.has(event.key)) {
                    const edit = getGesture()
                    if (edit?.pointer !== undefined) event.preventDefault()
                    else if (!edit) setGesture({ initial: settle(getValue()), thumb })
                  }
                }}
                onKeyUp={event => {
                  if (keys.has(event.key) && getGesture()?.pointer === undefined) finish(event.nativeEvent)
                }}
                onBlur={event => {
                  if (getGesture()?.thumb === thumb) finish(event.nativeEvent)
                }}
              />
            ))}
            <span className="tt-RangeSelector" data-part="rail" />
            <span className="tt-RangeSelector" data-part="interval" />
            <span className="tt-RangeSelector" data-part="start" />
            <span className="tt-RangeSelector" data-part="end" />
          </div>
          {renderPart(parts.scale, reading, props =>
            <Scale length={travel} {...props} min={min} max={max} orientation="horizontal" />)}
        </div>
        {renderPart(parts.endpoints, reading, props => <>
          <Value treatment="plain" format={timestamp} om={{ prefix: 'IN' }} {...props.start} value={start} />
          <Value treatment="plain" format={timestamp} om={{ prefix: 'OUT' }} {...props.end} value={end} />
        </>)}
        {renderPart(parts.distribution, reading, props =>
          <Sparkline plot="bars" width={travel - 16} {...props} om={props.om === false ? false : {
            ...props.om, latest: props.om?.latest ?? false
          }} />)}
        {renderPart(parts.binding, reading, props => <Binding {...props} />)}
      </div>
    </Frame>
  )
}

export default memo(RangeSelector)
