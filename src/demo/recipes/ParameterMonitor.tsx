import { Delta, Label, Sparkline, Value } from 'totemui-react'
import './ParameterMonitor.css'

export default function ParameterMonitor({ label, baseline, samples, window }: {
  label: string
  baseline: number
  samples: readonly number[]
  window?: number
}) {
  const current = samples.at(-1)
  return (
    <div className="demo-ParameterMonitor parameter">
      <div className="demo-ParameterMonitor">
        <Label text={label} tone="muted" />
        {current !== undefined && <>
          <Value value={current} om={{ unit: '%' }} />
          <Delta baseline={baseline} current={current} />
        </>}
      </div>
      <Sparkline samples={samples} plot="filled" om={{ latest: false, extrema: true, window }} />
    </div>
  )
}
