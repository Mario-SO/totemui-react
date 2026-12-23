import { memo, useRef, type ComponentProps, type CSSProperties } from 'react'
import type { Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { renderPart } from '../internal/part.js'
import { useIsomorphicLayoutEffect, useLive } from '../internal/state.js'
import Binding, { type BindingProps } from '../readouts/Binding.js'
import Label from '../readouts/Label.js'
import Meter from '../readouts/Meter.js'
import Value from '../readouts/Value.js'
import corners from '../assets/corners.svg'
import hoverCorners from '../assets/corners-wide.svg'

export type TriggerPadReading = Readonly<{ action: string; active: boolean; disabled: boolean }>
export type TriggerPadOM = {
  binding?: Part<TriggerPadReading, BindingProps>
  /** Previous pressure (0…1), hold (seconds) and configured repeat rate (Hz). */
  pressure?: Part<TriggerPadReading, number>
  hold?: Part<TriggerPadReading, number>
  repeat?: Part<TriggerPadReading, number>
}
type Native = Omit<ComponentProps<'button'>, keyof RootProps | 'children' | 'type' | 'disabled'>
export type TriggerPadProps = Native & RootProps & Regions<TriggerPadReading> & {
  action: string
  shortcut?: string
  disabled?: boolean
  om?: false | TriggerPadOM
  onHit?: (hit: { pressure: number | null; source: 'keyboard' | 'pointer' }) => void
  onRelease?: (release: { held: number; cancelled: boolean }) => void
}

// A numeric owner is a pointer ID. A string is the physical key that started the hold.
type Strike = { owner: number | string; start: number; button: HTMLButtonElement }

const art = { '--corners': `url("${corners}")`, '--hover': `url("${hoverCorners}")` } as CSSProperties

function capture(button: HTMLButtonElement, pointer: number) {
  try {
    button.setPointerCapture?.(pointer)
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error
  }
}

function TriggerPad({
  action, shortcut, disabled = false, om, className, style,
  above, below, leading, trailing, onHit, onRelease, onPointerDown, onPointerUp,
  onPointerCancel, onLostPointerCapture, onKeyDown, onKeyUp, onBlur, onClick, ...native
}: TriggerPadProps) {
  const [strike, setStrike, getStrike] = useLive<Strike | undefined>(undefined)
  const reading: TriggerPadReading = { action, active: !!strike, disabled }
  const parts = om || {}

  function hit(button: HTMLButtonElement, owner: string | number, pressure: number | null) {
    if (disabled || getStrike()) return
    setStrike({ button, owner, start: performance.now() })
    onHit?.({ pressure, source: typeof owner === 'number' ? 'pointer' : 'keyboard' })
  }

  function release(cancelled: boolean) {
    const held = getStrike()
    if (!held) return
    const { owner, start, button } = held
    setStrike(undefined)
    if (typeof owner === 'number' && button.hasPointerCapture?.(owner)) {
      button.releasePointerCapture(owner)
    }
    onRelease?.({ held: (performance.now() - start) / 1000, cancelled })
  }

  const latest = useRef(release)
  useIsomorphicLayoutEffect(() => { latest.current = release })
  useIsomorphicLayoutEffect(() => { if (disabled) latest.current(true) }, [disabled])
  useIsomorphicLayoutEffect(() => {
    const cancel = () => latest.current(true)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('blur', cancel)
      cancel()
    }
  }, [])

  return (
    <Frame family="TriggerPad" reading={reading} className={className} style={style}
      above={above} below={below} leading={leading} trailing={trailing}>
      <div className="tt-TriggerPad tt--stack">
        <div className="tt-TriggerPad tt--row">
          <button
            aria-keyshortcuts={shortcut}
            {...native} className="tt-TriggerPad" type="button" disabled={disabled}
            data-part="control" data-active={!!strike}
            onPointerDown={event => {
              onPointerDown?.(event)
              if (event.defaultPrevented || disabled || getStrike() || event.button !== 0) return
              const { currentTarget, pointerId, pressure } = event
              capture(currentTarget, pointerId)
              hit(currentTarget, pointerId, Number.isFinite(pressure) ? Math.max(0, Math.min(1, pressure)) : null)
            }}
            onPointerUp={event => {
              if (getStrike()?.owner === event.pointerId) release(false)
              onPointerUp?.(event)
            }}
            onPointerCancel={event => {
              if (getStrike()?.owner === event.pointerId) release(true)
              onPointerCancel?.(event)
            }}
            onLostPointerCapture={event => {
              if (getStrike()?.owner === event.pointerId) release(true)
              onLostPointerCapture?.(event)
            }}
            onKeyDown={event => {
              onKeyDown?.(event)
              if (event.defaultPrevented || event.nativeEvent.isComposing
                || event.metaKey || event.ctrlKey || event.altKey) return
              const key = event.key.toLowerCase()
              if (key !== ' ' && key !== 'enter' && key !== shortcut?.toLowerCase()) return
              event.preventDefault()
              if (!event.repeat) hit(event.currentTarget, event.code || key, null)
            }}
            onKeyUp={event => {
              if (getStrike()?.owner === (event.code || event.key.toLowerCase())) {
                event.preventDefault()
                release(false)
              }
              onKeyUp?.(event)
            }}
            onBlur={event => {
              release(true)
              onBlur?.(event)
            }}
            onClick={event => {
              onClick?.(event)
              // Assistive technology may send only a click.
              if (!event.defaultPrevented && event.detail === 0 && !getStrike()) {
                hit(event.currentTarget, 'click', null)
                release(false)
              }
            }}
          >
            <span className="tt-TriggerPad" data-part="face" style={art}>
              <span className="tt-TriggerPad">{action}</span>
            </span>
          </button>
          {parts.binding && (
            <div className="tt-TriggerPad" data-part="binding">
              {renderPart(parts.binding, reading, props => <Binding {...props} />)}
            </div>
          )}
          {om && (
            <div className="tt-TriggerPad tt--timing">
              {typeof om.hold === 'function' ? om.hold(reading)
                : typeof om.hold === 'number' &&
                  <div className="tt-TriggerPad" data-part="hold">
                    <Value treatment="plain" value={om.hold.toFixed(2)} om={{ prefix: 'LAST HOLD', unit: 's' }} />
                  </div>}
              {typeof om.repeat === 'function' ? om.repeat(reading)
                : typeof om.repeat === 'number' &&
                  <div className="tt-TriggerPad" data-part="repeat">
                    <Value treatment="plain" value={om.repeat} om={{ prefix: 'REPEAT', unit: 'Hz' }} />
                  </div>}
            </div>
          )}
        </div>
        {typeof parts.pressure === 'function' ? parts.pressure(reading)
          : typeof parts.pressure === 'number' && pressureLevel(parts.pressure)}
      </div>
    </Frame>
  )
}

function pressureLevel(pressure: number) {
  const level = Math.max(0, Math.min(1, pressure))
  return (
    <div className="tt-TriggerPad" data-part="pressure">
      <Label tone="muted" text="LAST PRESSURE" />
      <div className="tt-TriggerPad tt--level">
        <Meter aria-label="Last pressure" value={level} max={1} fill="segmented" om={false} />
        <Value treatment="plain" value={Math.round(level * 100)} om={{ unit: '%' }} />
      </div>
    </div>
  )
}

export default memo(TriggerPad)
