import { memo } from 'react'
import type { Part, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import Time, { type TimeProps } from './Time.js'
import on from '../assets/4439470c6b9081d4.svg'
import off from '../assets/e6ac696c76cd7dcd.svg'
import selected from '../assets/3b3e3ba6c4e94266.svg'
import pending from '../assets/04c342fb14e2889d.svg'

const indicators = {
  on: { asset: on, tone: 'green' },
  off: { asset: off, tone: 'muted' },
  selected: { asset: selected, tone: 'blue' },
  pending: { asset: pending, tone: 'pink' }
}

export type StateLampReading = Readonly<{ state: keyof typeof indicators }>
export type StateLampOM = {
  word?: boolean
  elapsed?: Part<StateLampReading, number | Omit<TimeProps, 'format' | 'value'> & { value: number }>
}
export type StateLampProps = RootProps & Regions<StateLampReading> & {
  state: StateLampReading['state']
  om?: false | StateLampOM
}

function StateLamp({ state, om, ...rest }: StateLampProps) {
  const reading: StateLampReading = { state }
  const indicator = indicators[state]
  const elapsed = om ? om.elapsed : undefined

  return (
    <Frame {...rest} family="StateLamp" reading={reading}>
      <div className="tt-StateLamp lamp" data-state={state}>
        <span className="tt-StateLamp" role="img" aria-label={state} style={{ color: `var(--tt-${indicator.tone})` }}>
          <span className="tt-StateLamp" data-part="indicator" style={{ maskImage: `url("${indicator.asset}")` }} />
          {om !== false && om?.word !== false &&
            <span className="tt-StateLamp" data-part="word">{state.toUpperCase()}</span>}
        </span>
        {elapsed !== false && elapsed !== undefined && (
          <div className="tt-StateLamp" data-part="elapsed">
            {typeof elapsed === 'function' ? elapsed(reading)
              : typeof elapsed === 'number' ? <Time format="elapsed" value={elapsed} />
                : <Time {...elapsed} format="elapsed" />}
          </div>
        )}
      </div>
    </Frame>
  )
}

export default memo(StateLamp)
