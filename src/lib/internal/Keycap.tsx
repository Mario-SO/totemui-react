import type { Face } from '../types.js'

export default function Keycap({ text, face }: { text: string; face?: Face }) {
  return (
    <kbd className="tt-Keycap" data-part="key" data-face={face}
      style={{ background: `var(--tt-${face ?? 'paper'})` }}>{text}</kbd>
  )
}
