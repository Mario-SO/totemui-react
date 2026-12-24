import type { Point, Tone } from '../types.js'
import Blip, { type BlipKind } from '../readouts/Blip.js'
import { cx } from './part.js'

/** A blip on a plot, with its tag kept inside the edges. It is a button when it can be selected. */
export default function Target({ id, kind, tone, tag, label, at, width, height, tagged, selected, onSelect }: {
  id: string
  kind: BlipKind
  tone?: Tone
  tag?: string
  label?: string
  at: Point
  width: number
  height: number
  tagged: boolean
  selected: boolean
  onSelect?: (id: string) => void
}) {
  const blip = <Blip kind={kind} tone={tone} above={({ tone }) =>
    tagged && tag !== undefined &&
      <span className={cx('tt-Target', at.x > width / 2 && 'tt--left')} data-part="tag"
        style={{
          background: `var(--tt-${tone})`,
          top: `${Math.max(-at.y + 1, Math.min(-8, height - 16 - at.y))}px`
        }}>{tag}</span>} />
  const name = label ?? tag ?? id
  // Speech control looks for the words on screen, so the name has to contain a visible tag.
  const spoken = tagged && tag && !` ${name} `.toLowerCase().includes(` ${tag} `.toLowerCase()) ? `${name}, ${tag}` : name
  return (
    <div className="tt-Target" data-part="blip" style={{ left: `${at.x}px`, top: `${at.y}px` }}>
      {onSelect
        ? <button type="button" className="tt-Target" aria-pressed={selected}
            aria-label={'Select ' + spoken} onClick={() => onSelect(id)}>{blip}</button>
        : blip}
    </div>
  )
}
