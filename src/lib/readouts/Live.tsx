import { memo } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import dim from '../assets/d9f20f1d837e0586.svg'
import bright from '../assets/8429f1ab19db2c96.svg'

const activity = {
  live: { strip: dim, word: 'LIVE', tone: 'red' },
  held: { strip: bright, word: 'HOLD', tone: 'pink' },
  offline: { strip: dim, word: 'IDLE', tone: 'muted' }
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
        <img className="tt-Live" data-part="strip" src={indicator.strip} width="96" height="12" alt="" />
        {om !== false && om?.word !== false &&
          <span className="tt-Live" data-part="word" style={{ color: `var(--tt-${indicator.tone})` }}>{indicator.word}</span>}
      </div>
    </Frame>
  )
}

export default memo(Live)
