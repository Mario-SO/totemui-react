import { memo, type ReactNode } from 'react'
import type { Region, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'

export type PanelReading = Readonly<{
  title: string
  titleStyle: 'tab' | 'caption'
}>
export type PanelOM = {
  content?: boolean | Region<PanelReading>
}
export type PanelProps = RootProps & Regions<PanelReading> & {
  title: string
  titleStyle?: PanelReading['titleStyle']
  children?: ReactNode
  om?: false | PanelOM
}

function Panel({ title, titleStyle = 'tab', children, om, ...rest }: PanelProps) {
  const reading: PanelReading = { title, titleStyle }
  const content = om === false ? false : om?.content
  const filled = children != null && typeof children !== 'boolean'

  return (
    <Frame {...rest} family="Panel" reading={reading} data-title-style={titleStyle}>
      <div className="tt-Panel tt--panel">
        <span className={cx('tt-Panel', titleStyle === 'tab' && 'tt--tab')} data-part="title">{title}</span>
        {typeof content === 'function'
          ? <div className="tt-Panel" data-part="content">{content(reading)}</div>
          : content !== false && filled && <div className="tt-Panel" data-part="content">{children}</div>}
      </div>
    </Frame>
  )
}

export default memo(Panel)
