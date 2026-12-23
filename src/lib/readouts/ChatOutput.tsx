import { memo, type CSSProperties } from 'react'
import type { Face, Part, Region, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { durationText } from '../internal/timeline.js'
import Live from './Live.js'

type Run = Readonly<{ text: string; highlight?: Face }>
export type ChatOutputReading = Readonly<{
  runs: readonly Run[]
  highlight: 'marker' | 'ink' | 'off'
  size: 'reading' | 'compact'
}>
export type ChatOutputOM = {
  header?: Part<ChatOutputReading, string>
  time?: Part<ChatOutputReading, number>
  streaming?: boolean | Region<ChatOutputReading>
}
export type ChatOutputProps = RootProps & Regions<ChatOutputReading> & {
  runs: readonly Run[]
  highlight?: ChatOutputReading['highlight']
  size?: ChatOutputReading['size']
  om?: false | ChatOutputOM
}

// Keep the literal newlines for copying, even when a blank line spans two runs.
function fragments(runs: readonly Run[]) {
  const parts: { text: string; face?: Face; blank: boolean }[] = []
  let afterBreak = false
  for (const run of runs) {
    for (const text of run.text.match(/[^\n]*\n|[^\n]+/g) ?? []) {
      const blank = afterBreak && (text === '\n' || text === '\r\n')
      parts.push({ text, face: run.highlight, blank })
      afterBreak = text.endsWith('\n')
    }
  }
  return parts
}

function ChatOutput({
  runs, highlight = 'marker', size = 'reading', om, ...rest
}: ChatOutputProps) {
  const reading: ChatOutputReading = { runs, highlight, size }
  const header = om && om.header
  const time = om && om.time
  const streaming = om && om.streaming
  const parts = fragments(runs)
  const timed = time !== false && time !== undefined

  return (
    <Frame {...rest} family="ChatOutput" reading={reading} data-size={size} data-highlight={highlight}>
      <div className={cx('tt-ChatOutput tt--chat', size === 'compact' && 'tt--compact')}>
        {(header || timed) &&
          <div className="tt-ChatOutput tt--row">
            {header &&
              <div className="tt-ChatOutput" data-part="header">
                {typeof header === 'function' ? header(reading)
                  : <span className="tt-ChatOutput">{header}</span>}
              </div>}
            <div className="tt-ChatOutput tt--divider" />
            {timed &&
              <div className="tt-ChatOutput" data-part="time">
                {typeof time === 'function' ? time(reading)
                  : <span className="tt-ChatOutput">{durationText(time)}</span>}
              </div>}
          </div>}
        <div className="tt-ChatOutput" data-part="response" aria-live="off">
          {parts.map((part, i) =>
            <span key={i}
              className={cx(
                'tt-ChatOutput',
                part.blank && 'tt--blank',
                !part.blank && part.face && highlight === 'marker' && 'tt--marker',
                part.face && highlight === 'ink' && 'tt--ink'
              )}
              style={part.face && { '--face': `var(--tt-${part.face})` } as CSSProperties}
            >{part.text}</span>)}
        </div>
        {streaming &&
          <div className="tt-ChatOutput" data-part="streaming">
            {typeof streaming === 'function' ? streaming(reading) : <Live state="live" />}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(ChatOutput)
