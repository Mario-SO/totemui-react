import { Fader, Label, Meter, Sparkline, Switch, Value } from 'totemui-react'
import './ChannelStrip.css'

export default function ChannelStrip({ gain, onGainChange, monitor, onMonitorChange, output, samples }: {
  gain: number
  onGainChange?: (gain: number) => void
  monitor: boolean
  onMonitorChange?: (monitor: boolean) => void
  output: number
  samples: readonly number[]
}) {
  return (
    <div className="demo-ChannelStrip strip">
      <div className="demo-ChannelStrip gain">
        <Fader label="GAIN" aria-label="Channel gain" value={gain} onValueChange={onGainChange}
          om={{ label: true, value: { om: { unit: '%' } }, scale: true }} />
        <Sparkline samples={samples} om={{ latest: false }} />
      </div>
      <div className="demo-ChannelStrip monitor">
        <Switch label="MONITOR" checked={monitor} onCheckedChange={onMonitorChange} om={{ label: true, state: true }} />
        <div className="demo-ChannelStrip level">
          <Label text="OUTPUT" tone="muted" />
          <div className="demo-ChannelStrip reading">
            <Meter value={output} aria-label="Channel output" om={{ scale: false, peak: 90 }} />
            <Value treatment="plain" value={output} om={{ unit: '%' }} />
          </div>
        </div>
      </div>
    </div>
  )
}
