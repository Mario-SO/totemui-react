/** One-color pixel art: the asset supplies the shape and `color` supplies a theme token. */
export default function Glyph({ src, width, height, color = 'currentColor' }: {
  src: string
  width: number
  height: number
  color?: string
}) {
  return (
    <span className="tt-Glyph" aria-hidden="true"
      style={{ width, height, backgroundColor: color, maskImage: `url("${src}")` }} />
  )
}
