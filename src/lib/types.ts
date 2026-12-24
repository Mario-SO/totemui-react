import type { CSSProperties, ReactNode } from 'react'

export type Face = 'blue' | 'green' | 'red' | 'pink'
export type Tone = 'paper' | 'muted' | Face
export type Orientation = 'horizontal' | 'vertical'
export type Interval = readonly [start: number, end: number]
export type Point = Readonly<{ x: number; y: number }>
/** Degrees. North and east are positive. */
export type LatLon = Readonly<{ lat: number; lon: number }>
export type AxisRange = Readonly<{ min: number; max: number; step?: number }>
/** How a value spreads along its travel. A log curve gives each octave equal room and needs `min` above zero. */
export type Curve = 'linear' | 'log'
export type Edit = { source: 'keyboard' | 'pointer' | 'text' | 'wheel'; originalEvent: Event }

export type RootProps = {
  id?: string
  className?: string
  style?: CSSProperties
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  [attribute: `data-${string}`]: string | number | boolean | undefined
}

/** A render function that receives the component's live reading. */
export type Region<R> = (reading: Readonly<R>) => ReactNode
export type Regions<R> = {
  above?: Region<R>
  leading?: Region<R>
  trailing?: Region<R>
  below?: Region<R>
}

/** A shorthand is safe only when the parent supplies all required inputs. */
export type Part<R, P> = P | Region<R> | false | ({} extends P ? true : never)
export type Owned<P, K extends keyof P> = Omit<P, K> & { [Key in K]?: never }
