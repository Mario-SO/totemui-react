import { memo } from 'react'
import type { Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import diamond from '../assets/f1acc5be611c6a17.svg'
import cross from '../assets/51eec6f6b7872b9c.svg'
import chevron from '../assets/93eb1e0af3bf65ac.svg'
import plus from '../assets/1dda14de85c6edbc.svg'
import rise from '../assets/61644e1540fc248b.svg'
import outline from '../assets/8f835545bba77f45.svg'
import bar from '../assets/fc5b1d1bdfe728f9.svg'
import peak from '../assets/abc1b6a8348eaff3.svg'
import cap from '../assets/f46ca847cd2aeb8c.svg'

function glyph(width: number, height: number, tone: Tone, asset?: string) {
  return { width, height, tone, mask: asset ? `url("${asset}")` : 'none' }
}

const glyphs = {
  square: glyph(4, 4, 'paper'),
  tick: glyph(1, 6, 'blue'),
  dot: glyph(3, 3, 'red'),
  diamond: glyph(10, 10, 'green', diamond),
  cross: glyph(10, 10, 'pink', cross),
  chevron: glyph(6, 10, 'blue', chevron),
  plus: glyph(10, 10, 'green', plus),
  rise: glyph(10, 10, 'red', rise),
  outline: glyph(10, 10, 'pink', outline),
  bar: glyph(12, 6, 'blue', bar),
  peak: glyph(10, 6, 'green', peak),
  cap: glyph(6, 10, 'paper', cap)
}

export type MarkerShape = keyof typeof glyphs
export type MarkerReading = Readonly<{ shape: MarkerShape; tone: Tone }>
export type MarkerOM = Record<string, never>
export type MarkerProps = RootProps & Regions<MarkerReading> & {
  shape: MarkerShape
  tone?: Tone
  om?: false | MarkerOM
}

function Marker({ shape, tone, om: _om, ...rest }: MarkerProps) {
  const symbol = glyphs[shape]
  const reading: MarkerReading = { shape, tone: tone ?? symbol.tone }

  return (
    <Frame {...rest} family="Marker" reading={reading}>
      <span aria-hidden="true" data-shape={shape} style={{
        width: symbol.width, height: symbol.height,
        backgroundColor: `var(--tt-${reading.tone})`, maskImage: symbol.mask
      }} />
    </Frame>
  )
}

export default memo(Marker)
