import { memo } from 'react'
import type { Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx, renderPart } from '../internal/part.js'
import Value, { type ValueProps } from './Value.js'

export type CounterReading = Readonly<{
  current: number
  total: number
  remaining: number
  layout: 'inline' | 'stacked'
}>
export type CounterOM = {
  remaining?: Part<CounterReading, Owned<ValueProps, 'value'>>
}
export type CounterProps = RootProps & Regions<CounterReading> & {
  current: number
  total: number
  layout?: CounterReading['layout']
  format?: (value: number) => string
  om?: false | CounterOM
}

function Counter({
  current, total, layout = 'inline', format = String, om, ...rest
}: CounterProps) {
  const remaining = total - current
  const reading: CounterReading = { current, total, remaining, layout }
  const detail = om ? om.remaining : undefined

  return (
    <Frame {...rest} family="Counter" reading={reading} data-layout={layout}>
      <div className={cx('tt-Counter tt--counter', layout === 'stacked' && 'tt--stacked')}>
        <div className="tt-Counter" data-part="count">
          <Value treatment="plain" value={format(current)} />
          <div className="tt-Counter" data-part="total">
            <span className="tt-Counter">/</span>
            <Value treatment="plain" value={format(total)} />
          </div>
        </div>
        {detail && (
          <div className="tt-Counter" data-part="remaining">
            {renderPart(detail, reading, props => <>
              <Value {...props} treatment={props.treatment ?? 'plain'} value={remaining}
                format={props.format ?? (() => format(remaining))} />
              <span className="tt-Counter">REMAINING</span>
            </>)}
          </div>
        )}
      </div>
    </Frame>
  )
}

export default memo(Counter)
