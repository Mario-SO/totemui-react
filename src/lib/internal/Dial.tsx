import { useRef, type KeyboardEvent } from 'react'
import type { Country } from '../countries.js'
import { cx } from './part.js'

const degree = Math.PI / 180
/** Letters are 8 px apart, and a code needs this much of the rim to itself. */
const letter = 8, room = 56

/** Codes around the top of a circle, with the chosen country named in the middle. */
export default function Dial({ label, countries, value, index, radius, center, show, onPick }: {
  label: string
  countries: readonly Country[]
  value?: Country
  /** The country at the top. With no value, the one the globe faces. */
  index: number
  radius: number
  center: { x: number; y: number }
  /** Draw the dial. Without it the control still works from the keyboard. */
  show: boolean
  onPick: (id: string) => void
}) {
  const typed = useRef({ text: '', at: 0 })
  const count = countries.length
  const spacing = Math.max(16, Math.ceil(room / (radius + 27) / degree))
  const reach = Math.min(Math.floor(80 / spacing), Math.floor((count - 1) / 2))
  const middle = value ? (value.label.length + 4) * letter / 2 : room / 2

  const slots = []
  let minor = '', major = ''
  if (show && count) {
    for (let angle = -80; angle <= 80; angle += spacing / 4) {
      const long = Math.abs(angle / spacing - Math.round(angle / spacing)) < 1e-6
      for (let i = 0; i < (long ? 7 : 3); i++) {
        const r = radius + 7 + i
        const dot = `M${Math.round(center.x + r * Math.sin(angle * degree))} ${Math.round(center.y - r * Math.cos(angle * degree))}h1v1h-1Z`
        if (long) major += dot
        else minor += dot
      }
    }
    for (let offset = -reach; offset <= reach; offset++) {
      const x = Math.round((radius + 27) * Math.sin(offset * spacing * degree))
      const drop = Math.round((radius + 27) * (1 - Math.cos(offset * spacing * degree)))
      // A long name pushes out the neighbors it would run into.
      if (offset && drop < 14 && Math.abs(x) - letter * 1.5 < middle) continue
      slots.push({ offset, x: center.x + x, y: center.y - radius - 27 + drop, country: countries[(index + offset + count) % count] })
    }
  }

  function step(event: KeyboardEvent) {
    if (!count || event.ctrlKey || event.metaKey || event.altKey) return
    let next: number
    switch (event.key) {
      // The first press takes the country at the top.
      case 'ArrowRight': case 'ArrowUp': next = value ? index + 1 : index; break
      case 'ArrowLeft': case 'ArrowDown': next = value ? index - 1 : index; break
      case 'PageUp': next = index + 10; break
      case 'PageDown': next = index - 10; break
      case 'Home': next = 0; break
      case 'End': next = count - 1; break
      default: {
        if (event.key.length !== 1 || event.key === ' ') return
        const last = typed.current
        const text = (event.timeStamp - last.at < 800 ? last.text : '') + event.key.toLowerCase()
        typed.current = { text, at: event.timeStamp }
        const starts = (country: Country) => country.label.toLowerCase().startsWith(text)
        // One letter moves on to the next match. More letters narrow the one in hand.
        const from = text.length > 1 ? 0 : 1
        next = -1
        for (let i = from; i < count + from; i++) {
          if (starts(countries[(index + i) % count])) { next = index + i; break }
        }
        if (next < 0) return
      }
    }
    event.preventDefault()
    onPick(countries[(next % count + count) % count].id)
  }

  return (
    <div className="tt-Dial tt--dial" data-part="dial" role="slider" tabIndex={0} aria-label={label}
      aria-valuemin={1} aria-valuemax={Math.max(1, count)} aria-valuenow={Math.min(count, index + 1) || 1}
      aria-valuetext={value?.label ?? 'None'} onKeyDown={step}>
      {show && <svg className="tt-Dial" aria-hidden="true" width="100%" height="100%" shapeRendering="crispEdges">
        <path d={minor} fill="var(--tt-line)" />
        <path d={major} fill="var(--tt-muted)" />
      </svg>}
      {slots.map(({ offset, x, y, country }) =>
        <span key={country.id} className={cx('tt-Dial', !offset && value && 'tt--chosen')} data-part="slot" aria-hidden="true"
          style={{ left: x, top: y }} onClick={() => onPick(country.id)}>
          {!offset && value ? country.label.toUpperCase() : country.id}
        </span>)}
    </div>
  )
}
