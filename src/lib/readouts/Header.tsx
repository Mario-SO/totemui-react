import { memo } from 'react'
import type { Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import FaceKeys, { type FaceKeysProps } from './FaceKeys.js'

export type HeaderReading = Readonly<{
  title: string
  treatment: 'inverse' | 'plain'
}>
export type HeaderOM = {
  keys?: Part<HeaderReading, Owned<FaceKeysProps, 'layout'>>
  status?: Part<HeaderReading, string>
  readouts?: Part<HeaderReading, {
    simulation: string | number
    motion: string | number
  }>
}
export type HeaderProps = RootProps & Regions<HeaderReading> & {
  title: string
  treatment?: HeaderReading['treatment']
  om?: false | HeaderOM
}

function Header({ title, treatment = 'inverse', om, ...rest }: HeaderProps) {
  const reading: HeaderReading = { title, treatment }
  const keys = om && om.keys
  const status = om && om.status
  const readouts = om && om.readouts

  return (
    <Frame {...rest} family="Header" reading={reading} data-treatment={treatment}>
      <div className="tt-Header tt--header">
        <div className="tt-Header">
          <div className="tt-Header tt--row">
            <span className={cx('tt-Header', treatment === 'inverse' && 'tt--inverse')} data-part="title">{title}</span>
            {keys &&
              <div className="tt-Header" data-part="keys">
                {renderPart(keys, reading, props => <FaceKeys {...props} layout="keys" />)}
              </div>}
          </div>
          {status !== false && status !== undefined &&
            <div className="tt-Header" data-part="status">
              {typeof status === 'function' ? status(reading) : status}
            </div>}
        </div>
        {readouts &&
          <div className="tt-Header" data-part="readouts">
            {renderPart(readouts, reading, ({ simulation, motion }) => <>
              <span className="tt-Header" data-part="simulation">
                {typeof simulation === 'number' ? `SIM ${simulation}` : simulation}
              </span>
              <span className="tt-Header" data-part="motion">
                {typeof motion === 'number' ? `MOT ${motion}` : motion}
              </span>
            </>)}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(Header)
