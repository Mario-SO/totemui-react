import { memo, Fragment } from 'react'
import type { Face, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import Glyph from '../internal/Glyph.js'
import Keycap from '../internal/Keycap.js'
import Label, { type LabelProps } from './Label.js'
import cross from '../assets/face-cross.svg'
import triangle from '../assets/face-triangle.svg'
import circle from '../assets/face-circle.svg'
import square from '../assets/face-square.svg'

const symbols = {
  blue: { src: cross, name: 'Cross' },
  green: { src: triangle, name: 'Triangle' },
  red: { src: circle, name: 'Circle' },
  pink: { src: square, name: 'Square' }
}

export type BindingReading = Readonly<{
  input: 'key' | 'chord' | 'gamepad' | 'midi'
  keys: readonly string[]
  face: Face
}>
export type BindingOM = {
  channel?: Part<BindingReading, string | LabelProps>
  action?: Part<BindingReading, string | LabelProps>
}
export type BindingProps = RootProps & Regions<BindingReading> & {
  input: BindingReading['input']
  keys: readonly string[]
  face?: Face
  om?: false | BindingOM
}

function caption(name: keyof BindingOM, om: BindingProps['om'], reading: BindingReading) {
  const part = om && om[name]
  if (!part) return null
  return (
    <div className="tt-Binding tt--caption" data-part={name}>
      {typeof part === 'function' ? part(reading)
        : <Label tone={name === 'channel' ? 'muted' : 'paper'} {...(typeof part === 'string' ? { text: part } : part)} />}
    </div>
  )
}

function Binding({ input, keys, face = 'blue', om, ...rest }: BindingProps) {
  const reading: BindingReading = { input, keys, face }

  return (
    <Frame {...rest} family="Binding" reading={reading} data-input={input} data-face={face}>
      <div className="tt-Binding tt--binding">
        {caption('channel', om, reading)}
        {input === 'gamepad'
          ? <span className="tt-Binding tt--symbol" role="img" aria-label={keys.join(' ') || symbols[face].name}
              style={{ background: `var(--tt-${face})` }}>
              <Glyph src={symbols[face].src} width={22} height={22} color="var(--tt-ink)" />
            </span>
          : input === 'midi'
            ? keys.length > 0 && <Keycap text={keys.join(' ')} face={face} />
            : keys.map((text, index) => (
              <Fragment key={index}>
                {input === 'chord' && index > 0 && <span className="tt-Binding">+</span>}
                <Keycap text={text} face={input === 'chord' && index < keys.length - 1 ? undefined : face} />
              </Fragment>
            ))}
        {caption('action', om, reading)}
      </div>
    </Frame>
  )
}

export default memo(Binding)
