import { memo } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'

const activity = {
  live: { strip: 'line', word: 'LIVE', tone: 'red' },
  held: { strip: 'muted', word: 'HOLD', tone: 'pink' },
  offline: { strip: 'line', word: 'IDLE', tone: 'muted' }
}

export type LiveReading = Readonly<{ state: keyof typeof activity }>
export type LiveOM = { word?: boolean }
export type LiveProps = RootProps & Regions<LiveReading> & {
  state: LiveReading['state']
  om?: false | LiveOM
}

function Live({ state, om, ...rest }: LiveProps) {
  const reading: LiveReading = { state }
  const indicator = activity[state]

  return (
    <Frame {...rest} family="Live" reading={reading} data-state={state}>
      <div className="tt-Live" role="img" aria-label={state}>
        <span className="tt-Live" data-part="strip" style={{ color: `var(--tt-${indicator.strip})` }} />
        {om !== false && om?.word !== false &&
          <span className="tt-Live" data-part="word" style={{ color: `var(--tt-${indicator.tone})` }}>{indicator.word}</span>}
      </div>
    </Frame>
  )
}

export default memo(Live)
