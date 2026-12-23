import { memo } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import checker from '../assets/7d071b5c0ad3aff4.svg'
import overlay from '../assets/10a55cdaef5353b4.svg'

export type PlayheadReading = Readonly<{ treatment: 'checker' | 'solid' | 'overlay' }>
export type PlayheadOM = { now?: boolean }
export type PlayheadProps = RootProps & Regions<PlayheadReading> & {
  treatment?: PlayheadReading['treatment']
  om?: false | PlayheadOM
}

function Playhead({ treatment = 'checker', om, ...rest }: PlayheadProps) {
  const reading: PlayheadReading = { treatment }

  return (
    <Frame {...rest} family="Playhead" reading={reading} data-treatment={treatment}>
      <div className={cx('tt-Playhead playhead', treatment === 'overlay' && 'overlay')}>
        {treatment !== 'solid' &&
          <span className="tt-Playhead" data-part="dither"
            style={{ backgroundImage: `url("${treatment === 'overlay' ? overlay : checker}")` }} />}
        <span className="tt-Playhead" data-part="cursor" />
        {treatment !== 'overlay' && <span className="tt-Playhead" data-part="baseline" />}
        {om !== false && om?.now !== false && <span className="tt-Playhead" data-part="now">NOW</span>}
      </div>
    </Frame>
  )
}

export default memo(Playhead)
