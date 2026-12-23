import { useState } from 'react'
import type { Interval, Point, TransportReading } from 'totemui-react'
import { movement } from './example.js'

export const seedSamples = [38, 42, 32, 35, 48, 52, 45, 45, 60, 80, 68, 35, 18, 25, 40, 45, 35, 50, 60, 52, 65, 90, 78, 62, 65, 55, 60, 70]
export const seedPoints: readonly Point[] = movement
export const seedInstruction = 'Use shorter steps.'

type Initial = { output?: number; loop?: Interval; playback?: TransportReading['playback'] }

/** `initial` changes the opening values; resets still return to the seeds. */
export function useSharedCatalog(initial: Initial = {}) {
  const [gain, writeGain] = useState(70)
  const [samples, setSamples] = useState<readonly number[]>(seedSamples)
  const [output, setOutput] = useState(initial.output ?? 50)
  const [baseline, setBaseline] = useState(50)
  const [active, setActive] = useState(true)
  const [points, setPoints] = useState(seedPoints)
  const [playhead, setPlayhead] = useState(24)
  const [loop, setLoop] = useState<Interval>(initial.loop ?? [12, 36])
  const [playback, setPlayback] = useState<TransportReading['playback']>(initial.playback ?? 'paused')
  const [step, setStep] = useState(8)
  const [hits, setHits] = useState(0)
  const [used, setUsed] = useState(700)
  const [wheelSelection, setWheelSelection] = useState('expand')
  const [instruction, setInstruction] = useState(seedInstruction)

  const point = points[points.length - 1]
  const previous = points[points.length - 2] ?? points[0]
  const liveFromPlayback = playback === 'playing' ? 'live' as const
    : playback === 'stopped' ? 'offline' as const
      : 'held' as const

  function setGain(value: number) {
    writeGain(value)
    setSamples(samples => value === samples[samples.length - 1] ? samples : [...samples.slice(1), value])
  }

  function move(next: Point) {
    setPoints(points => {
      const current = points[points.length - 1]
      return next.x === current.x && next.y === current.y ? points : [...points.slice(1), next]
    })
  }

  function resetLevel() {
    writeGain(70)
    setSamples(seedSamples)
    setOutput(50)
    setBaseline(50)
  }

  function resetToggle() {
    setActive(true)
  }

  function resetSpatial() {
    setPoints(seedPoints)
  }

  function resetTimeline() {
    setPlayhead(24)
    setLoop([12, 36])
    setPlayback('paused')
  }

  function resetCount() {
    setStep(8)
    setHits(0)
    setUsed(700)
  }

  function resetWheel() {
    setWheelSelection('expand')
  }

  function resetText() {
    setInstruction(seedInstruction)
  }

  function resetAll() {
    resetLevel()
    resetToggle()
    resetSpatial()
    resetTimeline()
    resetCount()
    resetWheel()
    resetText()
  }

  function resetLinked(id: string) {
    if (id === 'fader' || id === 'value' || id === 'meter' || id === 'spark' || id === 'delta') resetLevel()
    else if (id === 'switch' || id === 'lamp') resetToggle()
    else if (id === 'pad' || id === 'grid' || id === 'trail') resetSpatial()
    else if (id === 'scrub' || id === 'range' || id === 'trans' || id === 'play' || id === 'time' || id === 'axis' || id === 'lane' || id === 'live') {
      resetTimeline()
    }
    else if (id === 'trig' || id === 'step' || id === 'count') resetCount()
    else if (id === 'wheel' || id === 'wslot' || id === 'wsel') resetWheel()
    else if (id === 'input') resetText()
  }

  return {
    gain, setGain, samples, setSamples, output, setOutput, baseline, setBaseline, active, setActive,
    points, setPoints, playhead, setPlayhead, loop, setLoop, playback, setPlayback, step, setStep,
    hits, setHits, used, setUsed, wheelSelection, setWheelSelection, instruction, setInstruction,
    point, previous, liveFromPlayback, move,
    resetLevel, resetToggle, resetSpatial, resetTimeline, resetCount, resetWheel, resetText, resetAll, resetLinked
  }
}

export type SharedCatalog = ReturnType<typeof useSharedCatalog>
