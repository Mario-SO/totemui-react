import { memo } from 'react'
import type { Region, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'

export type CalloutReading = Readonly<{
  lines: readonly [string, string, string?]
  accent: 'neutral' | 'signal' | 'secondary'
}>
export type CalloutOM = { third?: boolean | Region<CalloutReading> }
export type CalloutProps = RootProps & Regions<CalloutReading> & {
  lines: CalloutReading['lines']
  accent?: CalloutReading['accent']
  om?: false | CalloutOM
}

function Callout({ lines, accent = 'neutral', om, ...rest }: CalloutProps) {
  const reading: CalloutReading = { lines, accent }
  const third = om === false ? false : om?.third

  return (
    <Frame {...rest} family="Callout" reading={reading} data-accent={accent}>
      <div className={cx('tt-Callout tt--callout', accent !== 'neutral' && 'tt--' + accent)}>
        <span className="tt-Callout" data-part="first">{lines[0]}</span>
        <span className="tt-Callout" data-part="second">{lines[1]}</span>
        {typeof third === 'function'
          ? <div className="tt-Callout" data-part="third">{third(reading)}</div>
          : third !== false && lines[2] && <span className="tt-Callout" data-part="third">{lines[2]}</span>}
      </div>
    </Frame>
  )
}

export default memo(Callout)
