import { useRef, type ReactNode } from 'react'
import { useIsomorphicLayoutEffect } from '../internal/state.js'
import { clampDepth, useParallax } from '../parallax.js'

export type LayerProps = {
  d?: number
  interactive?: boolean
  children: ReactNode
}

// A stable object: React never rewrites the transform that the clock updates in place.
const origin = { transform: 'translate(0px, 0px)' }

export default function Layer({ d = 0, interactive = false, children }: LayerProps) {
  const parallax = useParallax()
  const host = useRef<HTMLDivElement>(null)
  const depth = useRef(d)

  useIsomorphicLayoutEffect(() => { depth.current = d }, [d])
  useIsomorphicLayoutEffect(() => {
    const node = host.current
    if (!parallax || !node) return
    node.style.transform = origin.transform
    return parallax.register({ node, depth: () => clampDepth(depth.current), x: 0, y: 0 })
  }, [parallax])

  if (!parallax) return children
  return (
    <div ref={host} className="tt-Layer" data-parallax-layer=""
      data-interactive={interactive ? 'true' : undefined}
      aria-hidden={interactive ? undefined : true} style={origin}>
      {children}
    </div>
  )
}
