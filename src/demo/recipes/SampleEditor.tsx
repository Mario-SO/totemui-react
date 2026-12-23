import { useEffect, useEffectEvent, useState } from 'react'
import { RangeSelector, Scrubber, Transport } from 'totemui-react'
import type { Interval, TransportCommand, TransportReading } from 'totemui-react'
import { clock } from '../motion.js'
import './SampleEditor.css'

const duration = 60

export default function SampleEditor({ position, onPositionChange, looping = true }: {
  position: number
  onPositionChange: (position: number) => void
  looping?: boolean
}) {
  const [loop, setLoop] = useState<Interval>([12, 36])
  const [playback, setPlayback] = useState<TransportReading['playback']>('paused')

  function seek(next: number) {
    setPlayback('paused')
    onPositionChange(Math.max(0, Math.min(duration, next)))
  }

  function command(action: TransportCommand) {
    if (action === 'forward' || action === 'back') {
      seek(position + (action === 'forward' ? 1 : -1))
    } else if (action === 'play') {
      if (looping && (position < loop[0] || position >= loop[1])) onPositionChange(loop[0])
      else if (position >= duration) onPositionChange(0)
      setPlayback('playing')
    } else {
      if (action === 'stop') onPositionChange(0)
      setPlayback(action === 'stop' ? 'stopped' : 'paused')
    }
  }

  const advance = useEffectEvent((ms: number) => {
    const next = position + ms / 1000
    if (looping && next < loop[0]) onPositionChange(loop[0])
    else if (looping && next >= loop[1]) onPositionChange(loop[0] + (next - loop[1]) % (loop[1] - loop[0]))
    else if (next >= duration) seek(duration)
    else onPositionChange(next)
  })

  // Keep the one-second seek resolution independent of playhead sampling.
  useEffect(() => {
    if (playback !== 'playing') return
    return clock.subscribe('motion', ms => advance(ms))
  }, [playback])

  return (
    <div className="demo-SampleEditor editor">
      <div className="demo-SampleEditor timeline">
        <Scrubber label="SEEK" value={position} onValueChange={seek} duration={duration}
          om={{ label: true, scale: true, bufferedRange: [0, 48], markers: [
            { time: 12, shape: 'square' }, { time: 36, shape: 'dot' }, { time: 53, shape: 'tick' }
          ] }} />
        <RangeSelector label="LOOP" value={loop} onValueChange={setLoop} max={duration} minSpan={1}
          om={{ label: true, endpoints: true, span: true }} />
      </div>
      <Transport label="Playback" position={position} duration={duration} playback={playback} onCommand={command}
        om={{ status: true, clock: true, speed: 1, progress: true,
          binding: { input: 'key', keys: ['SPACE'], face: 'green' } }} />
    </div>
  )
}
