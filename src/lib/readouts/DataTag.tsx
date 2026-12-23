import { memo } from 'react'
import type { Region, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'

export type DataTagReading = Readonly<{
  title: string
  value: string | number | undefined
  state: 'selected' | 'idle' | 'pinned'
}>
export type DataTagOM = {
  value?: boolean | Region<DataTagReading>
  leader?: boolean
}
export type DataTagProps = RootProps & Regions<DataTagReading> & {
  title: string
  value?: string | number
  state?: DataTagReading['state']
  om?: false | DataTagOM
}

function DataTag({ title, value, state = 'selected', om, ...rest }: DataTagProps) {
  const reading: DataTagReading = { title, value, state }
  const detail = om && om.value

  return (
    <Frame {...rest} family="DataTag" reading={reading} data-state={state}>
      <div className={cx('tt-DataTag tt--tag', state === 'selected' && 'tt--selected', state === 'pinned' && 'tt--pinned')}>
        {om !== false && om?.leader !== false &&
          <span className="tt-DataTag" data-part="leader" aria-hidden="true" />}
        <div className="tt-DataTag tt--content">
          <span className="tt-DataTag" data-part="title">{title}</span>
          {typeof detail === 'function'
            ? <div className="tt-DataTag" data-part="value">{detail(reading)}</div>
            : detail !== false && value !== undefined &&
              <span className="tt-DataTag" data-part="value">{value}</span>}
        </div>
      </div>
    </Frame>
  )
}

export default memo(DataTag)
