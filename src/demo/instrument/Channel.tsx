import { Callout, FrequencyTag, Status, type Treatment } from 'totemui-react'
import { parameters } from './data.js'
import './Channel.css'

export default function Channel({ treatment = 'inverse', footer = true }: {
  treatment?: Treatment
  footer?: boolean
}) {
  return (
    <div className="demo-Channel channel">
      <div className="demo-Channel stack">
        <FrequencyTag frequency="134.95" state="idle" />
        <FrequencyTag frequency="130.02" state="selected" />
        <FrequencyTag frequency="120.10" state="live" />
        <Callout lines={['SIG 35', 'SNR -7', 'DUR 6.9s']} accent="signal" />
      </div>
      <Status treatment={treatment} items={parameters} om={{ footer: footer && { rate: 122, depth: 49 } }} />
    </div>
  )
}
