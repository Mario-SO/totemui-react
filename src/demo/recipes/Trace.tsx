import { EventLanes, Label, Time, type Interval, type LaneEvent } from 'totemui-react'
import './Trace.css'

// The lane uses seconds relative to submission. A cursor can advance without an acknowledgement.
export default function Trace({ sentAt, instruction, cursor, appliedAt, excerpt, window: interval = [-2, 15.3] }: {
  sentAt: Date
  instruction: string
  cursor: number
  appliedAt?: Date
  excerpt?: string
  window?: Interval
}) {
  const events: LaneEvent[] = [
    { time: 0, shape: 'dot', tone: 'paper' },
    ...appliedAt ? [{ time: (appliedAt.getTime() - sentAt.getTime()) / 1000, shape: 'chevron' as const }] : []
  ]
  return (
    <div className="demo-Trace trace">
      <div className="demo-Trace row" aria-live="polite">
        <Label text={appliedAt ? 'APPLIED' : 'PENDING'} tone={appliedAt ? 'blue' : 'paper'} />
        <Label text="SENT" tone="muted" />
        <Time format="clock" value={sentAt} />
      </div>
      <EventLanes tracks={[{ id: 'message', label: 'Message', events }]} window={interval}
        om={{ labels: false, playhead: { at: cursor, om: { now: false } } }} />
      <div className="demo-Trace row">
        <Label text={appliedAt ? 'OUT' : 'IN'} tone="muted" />
        <Label className="excerpt" text={appliedAt ? excerpt ?? '' : instruction} />
      </div>
    </div>
  )
}
