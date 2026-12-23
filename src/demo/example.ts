import type { ChatOutputReading, Point } from 'totemui-react'

export const movement: readonly Point[] = [
  { x: -46, y: -26 }, { x: -39, y: -13 }, { x: -30, y: -5 }, { x: -14, y: -1 },
  { x: 3, y: -5 }, { x: 13, y: -20 }, { x: 6, y: -35 }, { x: -11, y: -36 },
  { x: -24, y: -20 }, { x: -20, y: 1 }, { x: -2, y: 19 }, { x: 22, y: 18 },
  { x: 39, y: 5 }, { x: 35, y: -11 }, { x: 25, y: -8 }, { x: 17, y: 12 },
  { x: 25, y: 32 }, { x: 39, y: 41 }
]

export const response: ChatOutputReading['runs'] = [
  { text: 'Play a click every ' },
  { text: '10\u00a0ms', highlight: 'blue' },
  { text: ' and you get 100 clicks a second. They blend into a low buzz at ' },
  { text: '100\u00a0Hz', highlight: 'green' },
  { text: '.\n\nCut the gap to ' },
  { text: '5\u00a0ms', highlight: 'pink' },
  { text: '. Twice as many clicks fit into each second, so the pitch rises an octave to ' },
  { text: '200\u00a0Hz', highlight: 'red' },
  { text: '.' }
]
