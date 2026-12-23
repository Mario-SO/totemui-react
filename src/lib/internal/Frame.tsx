import type { ReactNode } from 'react'
import type { Regions, RootProps } from '../types.js'
import { cx } from './part.js'

type Props<R> = RootProps & Regions<R> & {
  family: string
  reading: R
  children: ReactNode
}

export default function Frame<R>({
  family, reading, children, above, leading, trailing, below, className, ...attributes
}: Props<R>) {
  return (
    <div {...attributes} className={cx('tt-Frame', className)} data-totem={family}>
      {above && <div className="tt-Frame" data-part="above">{above(reading)}</div>}
      {leading && <div className="tt-Frame" data-part="leading">{leading(reading)}</div>}
      <div className="tt-Frame" data-part="core">{children}</div>
      {trailing && <div className="tt-Frame" data-part="trailing">{trailing(reading)}</div>}
      {below && <div className="tt-Frame" data-part="below">{below(reading)}</div>}
    </div>
  )
}
