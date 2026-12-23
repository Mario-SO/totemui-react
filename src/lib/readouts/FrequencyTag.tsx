import { memo } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'

export type FrequencyTagReading = Readonly<{
  frequency: string
  state: 'selected' | 'idle' | 'live'
}>
export type FrequencyTagOM = { leader?: boolean }
export type FrequencyTagProps = RootProps & Regions<FrequencyTagReading> & {
  frequency: string
  state?: FrequencyTagReading['state']
  om?: false | FrequencyTagOM
}

function FrequencyTag({ frequency, state = 'selected', om, ...rest }: FrequencyTagProps) {
  const reading: FrequencyTagReading = { frequency, state }

  return (
    <Frame {...rest} family="FrequencyTag" reading={reading} data-state={state}>
      <div className="tt-FrequencyTag tt--tag">
        {om !== false && om?.leader !== false &&
          <span className="tt-FrequencyTag" data-part="leader" aria-hidden="true" />}
        <span className={cx('tt-FrequencyTag', state === 'selected' && 'tt--selected', state === 'live' && 'tt--live')}
          data-part="frequency">{frequency}</span>
      </div>
    </Frame>
  )
}

export default memo(FrequencyTag)
