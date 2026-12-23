import { useRef, useState, type ReactNode } from 'react'
import { useIsomorphicLayoutEffect, usePrefersReducedMotion } from '../internal/state.js'
import { ParallaxProvider, type ParallaxClock, type ParallaxInput } from '../parallax.js'
import { createParallax } from './controller.js'

export type ParallaxContextProps = {
  clock: ParallaxClock
  travel?: number
  disabled?: boolean
  input?: ParallaxInput
  children: ReactNode
}

export default function ParallaxContext({
  clock, travel = 4, disabled = false, input = 'pointer', children
}: ParallaxContextProps) {
  const resting = usePrefersReducedMotion() || disabled
  const root = useRef<HTMLDivElement>(null)
  const [parallax] = useState(() => createParallax({ clock, travel, resting, input }))

  useIsomorphicLayoutEffect(() => { parallax.update({ clock, travel, resting, input }) },
    [parallax, clock, travel, resting, input])
  useIsomorphicLayoutEffect(() => parallax.mount(root.current!), [parallax])

  return (
    <div className="tt-ParallaxContext tt--parallax" ref={root}>
      <ParallaxProvider value={parallax.handle}>{children}</ParallaxProvider>
    </div>
  )
}
