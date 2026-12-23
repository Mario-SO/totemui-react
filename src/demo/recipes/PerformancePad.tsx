import { useRef, useState } from 'react'
import { Label, TriggerPad } from 'totemui-react'

const unknownPressure = () => <Label text="LAST PRESSURE —" tone="muted" />

export default function PerformancePad() {
  const [last, setLast] = useState({ pressure: 0.7 as number | null, hold: 0.4, repeat: 4 })
  const pending = useRef<number | null>(null)

  return (
    <TriggerPad action="HIT" shortcut="K"
      om={{
        binding: { input: 'key', keys: ['K'], face: 'green' },
        pressure: last.pressure ?? unknownPressure,
        hold: last.hold,
        repeat: last.repeat
      }}
      onHit={({ pressure }) => { pending.current = pressure }}
      onRelease={({ held, cancelled }) => {
        if (!cancelled) setLast({ pressure: pending.current, hold: held, repeat: last.repeat })
      }}
    />
  )
}
