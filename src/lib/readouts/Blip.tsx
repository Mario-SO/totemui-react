import { memo } from 'react'
import type { Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import Marker from './Marker.js'

const tones = {
  tick: 'blue',
  chevron: 'pink',
  cross: 'pink',
  plus: 'green',
  dot: 'red',
  diamond: 'green'
} as const

export type BlipKind = keyof typeof tones
export type BlipReading = Readonly<{ kind: BlipKind; tone: Tone }>
export type BlipOM = Record<string, never>
export type BlipProps = RootProps & Regions<BlipReading> & {
  kind: BlipKind
  tone?: Tone
  om?: false | BlipOM
}

function Blip({ kind, tone, om: _om, ...rest }: BlipProps) {
  const reading: BlipReading = { kind, tone: tone ?? tones[kind] }

  return (
    <Frame {...rest} family="Blip" reading={reading}>
      {kind === 'tick' || kind === 'chevron'
        ? <span className="tt-Blip" aria-hidden="true" data-kind={kind}
          style={{ backgroundColor: `var(--tt-${reading.tone})` }} />
        : <Marker shape={kind} tone={reading.tone} />}
    </Frame>
  )
}

export default memo(Blip)
