import type { ReactNode } from 'react'
import type { Part } from '../types.js'

type Config<P> = Exclude<P, true | false | ((...args: never[]) => unknown)>

/** Render an OM part: a custom region, a configured readout, the `true` shorthand, or nothing. */
export function renderPart<R, P extends object>(
  part: Part<R, P> | true | undefined, reading: R, render: (props: Config<P>) => ReactNode
): ReactNode {
  if (typeof part === 'function') return (part as (reading: R) => ReactNode)(reading)
  if (!part) return null
  return render((part === true ? {} : part) as Config<P>)
}

/** Join the scope class, conditional names and any caller class. */
export function cx(...names: (string | false | null | undefined)[]) {
  return names.filter(Boolean).join(' ')
}
