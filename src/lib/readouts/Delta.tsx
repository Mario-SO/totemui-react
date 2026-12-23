import { memo } from 'react'
import type { Owned, Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import Glyph from '../internal/Glyph.js'
import { cx, renderPart } from '../internal/part.js'
import Value, { type ValueProps } from './Value.js'
import arrow from '../assets/arrow.svg'

export type DeltaReading = Readonly<{
  baseline: number
  current: number
  difference: number
  layout: 'inline' | 'stacked'
}>
export type DeltaOM = {
  current?: Part<DeltaReading, Owned<ValueProps, 'value'>>
}
export type DeltaProps = RootProps & Regions<DeltaReading> & {
  baseline: number
  current: number
  layout?: DeltaReading['layout']
  format?: (value: number) => string
  om?: false | DeltaOM
}

// Round subtraction to the finer input precision, including scientific notation.
function places(value: number) {
  const [digits, exponent = '0'] = String(value).split('e')
  return (digits.split('.')[1]?.length ?? 0) - Number(exponent)
}

function change(current: number, baseline: number) {
  const result = current - baseline
  if (!Number.isFinite(result)) throw new RangeError('Delta requires a finite difference')
  const precision = Math.max(0, places(current), places(baseline))
  return Number(precision <= 100 ? result.toFixed(precision) : result.toPrecision(15)) || 0
}

function sign(difference: number, text: string) {
  if (difference > 0 && !text.startsWith('+')) return '+' + text
  if (difference < 0 && !/[-−]/.test(text)) return '-' + text
  return text
}

function Delta({
  baseline, current, layout = 'inline', format = String, om, ...rest
}: DeltaProps) {
  const difference = change(current, baseline)
  const reading: DeltaReading = { baseline, current, difference, layout }
  const detail = om ? om.current : undefined

  return (
    <Frame {...rest} family="Delta" reading={reading} data-layout={layout}>
      <div className={cx('tt-Delta tt--delta', layout === 'stacked' && 'tt--stacked')}>
        <div className="tt-Delta" data-part="comparison">
          <Value treatment="plain" value={format(baseline)} />
          {detail && (
            <div className="tt-Delta" data-part="current">
              <Glyph src={arrow} width={9} height={7} color="var(--tt-muted)" />
              {renderPart(detail, reading, props =>
                <Value {...props} treatment={props.treatment ?? 'plain'} value={current}
                  format={props.format ?? (() => format(current))} />)}
            </div>
          )}
        </div>
        <div className="tt-Delta" data-part="difference">
          <span className="tt-Delta">(</span>
          <Value treatment="accent" value={sign(difference, format(difference))} />
          <span className="tt-Delta">)</span>
        </div>
      </div>
    </Frame>
  )
}

export default memo(Delta)
