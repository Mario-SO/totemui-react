import { memo } from 'react'
import type { Face, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import Keycap from '../internal/Keycap.js'
import { cx } from '../internal/part.js'

export type FaceKeysReading = Readonly<{
  keys: readonly Readonly<{ key: string; action: string; face: Face }>[]
  layout: 'legend' | 'keys' | 'inline'
  title?: string
}>
export type FaceKeysOM = Record<string, never>
export type FaceKeysProps = RootProps & Regions<FaceKeysReading> & {
  keys: FaceKeysReading['keys']
  layout?: FaceKeysReading['layout']
  title?: string
  om?: false | FaceKeysOM
}

function FaceKeys({ keys, layout = 'legend', title, om: _om, ...rest }: FaceKeysProps) {
  const reading: FaceKeysReading = { keys, layout, title }
  const legend = keys.map(({ key, action }) => `${key} ${action}`).join(' · ')

  return (
    <Frame {...rest} family="FaceKeys" reading={reading} data-layout={layout}>
      <div className={cx('tt-FaceKeys', layout === 'legend' && 'tt--expanded')}>
        <div className="tt-FaceKeys tt--row">
          {layout === 'legend' && title && <span className="tt-FaceKeys" data-part="title">{title}</span>}
          <div className={cx('tt-FaceKeys', layout !== 'keys' && 'tt--shifted')} data-part="keys" role="group"
            aria-label={layout === 'legend' ? undefined : legend} aria-hidden={layout === 'legend'}>
            {keys.map(({ key, face }, i) => <Keycap key={i} text={key} face={face} />)}
          </div>
        </div>
        {layout === 'legend' && legend && <div className="tt-FaceKeys" data-part="legend">{legend}</div>}
      </div>
    </Frame>
  )
}

export default memo(FaceKeys)
