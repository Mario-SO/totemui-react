import { memo, type CSSProperties } from 'react'
import type { Interval, Owned, Part, Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { pixels } from '../internal/range.js'
import { timePixel } from '../internal/timeline.js'
import Marker, { type MarkerShape } from './Marker.js'
import Playhead, { type PlayheadProps } from './Playhead.js'

export type LaneEvent = Readonly<{ time: number; shape: MarkerShape; tone?: Tone; detail?: boolean }>
export type Track = Readonly<{ id: string; label: string; events: readonly LaneEvent[] }>
export type EventLanesReading = Readonly<{
  tracks: readonly Track[]
  window: Interval
  density: 'full' | 'sparse'
}>
export type EventLanesOM = {
  labels?: boolean
  playhead?: Part<EventLanesReading, Owned<PlayheadProps, 'treatment'> & { at: number }>
}
export type EventLanesProps = RootProps & Regions<EventLanesReading> & {
  tracks: readonly Track[]
  window: Interval
  /** Sparse hides only events the host flagged as secondary detail. */
  density?: EventLanesReading['density']
  /** Width of the plot in whole pixels, without its labels. */
  length?: number
  om?: false | EventLanesOM
}

const rowHeight = 20

function EventLanes({
  tracks, window: interval, density = 'full', length = 174, om, ...rest
}: EventLanesProps) {
  const reading: EventLanesReading = { tracks, window: interval, density }
  const width = pixels(length, 24)
  const labels = om !== false && om?.labels !== false
  const playhead = om && om.playhead

  function visible(time: number) {
    return time >= interval[0] && time <= interval[1]
  }
  const lanes = tracks.map(track => ({
    ...track,
    events: track.events.filter(event => visible(event.time) && (density === 'full' || !event.detail))
  }))

  function overlay({ at, ...props }: Owned<PlayheadProps, 'treatment'> & { at: number }) {
    if (!visible(at)) return null
    const x = timePixel(at, interval, width)
    return (
      <div className="tt-EventLanes" data-part="playhead" role="img" aria-label={`Playhead at ${at}s`}
        style={{
          left: `${x - 24}px`,
          '--tt-playhead-now-left': x + 32 > width ? '-8px' : undefined,
          '--tt-playhead-height': `${tracks.length * rowHeight}px`
        } as CSSProperties}>
        <Playhead {...props} treatment="overlay" />
      </div>
    )
  }

  return (
    <Frame {...rest} family="EventLanes" reading={reading} data-density={density}>
      {labels &&
        <div className="tt-EventLanes" data-part="labels" aria-hidden="true">
          {tracks.map(track =>
            <div key={track.id} className="tt-EventLanes" style={{ height: `${rowHeight}px` }}>{track.label}</div>)}
        </div>}
      <div className="tt-EventLanes tt--plot" style={{ width: `${width}px` }}>
        {lanes.map(track => {
          const events = track.events.map(e => `${e.shape} at ${e.time}s`).join(', ')
          return (
            <div key={track.id} className="tt-EventLanes" data-part="track" data-track={track.id}
              style={{ height: `${rowHeight}px` }} role="img" aria-label={`${track.label}, ${events || 'no events'}`}>
              <div className="tt-EventLanes" data-part="rule" />
              {track.events.map((event, i) =>
                <div key={i} className={cx('tt-EventLanes', event.shape === 'tick' && 'tt--tick')} data-part="event"
                  style={{ left: `${timePixel(event.time, interval, width)}px` }}>
                  <Marker shape={event.shape} tone={event.tone} />
                </div>)}
            </div>
          )
        })}
        {playhead && tracks.length > 0 && (typeof playhead === 'function'
          ? <div className="tt-EventLanes" data-part="playhead">{playhead(reading)}</div>
          : overlay(playhead))}
      </div>
    </Frame>
  )
}

export default memo(EventLanes)
