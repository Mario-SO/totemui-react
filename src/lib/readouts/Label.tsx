import { memo } from 'react'
import type { Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'

export type LabelReading = Readonly<{ text: string; tone: Tone }>
export type LabelOM = { rule?: boolean; id?: string | false }
export type LabelProps = RootProps & Regions<LabelReading> & {
  text: string
  tone?: Tone
  om?: false | LabelOM
}

function Label({ text, tone = 'paper', om, ...rest }: LabelProps) {
  const reading: LabelReading = { text, tone }

  return (
    <Frame {...rest} family="Label" reading={reading}>
      <span className="tt-Label tt--label" style={{ color: `var(--tt-${tone})` }}>
        {om && om.rule && <span className="tt-Label" data-part="rule" aria-hidden="true" />}
        {om && typeof om.id === 'string' && <span className="tt-Label" data-part="id">{om.id}</span>}
        <span className="tt-Label" data-part="text">{text}</span>
      </span>
    </Frame>
  )
}

export default memo(Label)
