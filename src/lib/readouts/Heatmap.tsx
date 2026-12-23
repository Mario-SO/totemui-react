import { memo, type CSSProperties } from 'react'
import type { Face, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { pixels } from '../internal/range.js'

export type HeatmapRow = Readonly<{
  id: string
  label: string
  /** One per column. NaN leaves a gap. */
  values: readonly number[]
}>
export type HeatmapReading = Readonly<{ rows: readonly HeatmapRow[]; columns: readonly string[]; min: number; max: number }>
export type HeatmapOM = {
  labels?: boolean
  /** Name every nth column, or none. */
  columns?: number | false
  /** The shades from low to high. */
  key?: boolean
}
export type HeatmapProps = RootProps & Regions<HeatmapReading> & {
  label: string
  rows: readonly HeatmapRow[]
  /** Column names. */
  columns: readonly string[]
  min?: number
  max?: number
  tone?: Face
  /** Side of a cell in whole pixels, including its 1 px gap. */
  cell?: number
  format?: (value: number) => string
  om?: false | HeatmapOM
}

const shades = [0, 1, 2, 3, 4]

function Heatmap({
  label, rows, columns, min = 0, max = 100, tone = 'blue', cell = 12, format = String, om, ...rest
}: HeatmapProps) {
  if (!(Number.isFinite(min) && Number.isFinite(max) && min < max)) throw new RangeError('Heatmap requires finite bounds with min < max')
  const reading: HeatmapReading = { rows, columns, min, max }
  const every = om === false || om?.columns === false ? 0 : Math.max(1, Math.round(om?.columns ?? 1))
  const labels = !(om === false || om?.labels === false)
  // The lowest shade means "nothing above the minimum", so faint activity is never lost in it.
  const shade = (value: number) => value <= min ? 0 : Math.min(4, 1 + Math.floor((value - min) / (max - min) * 4))

  return (
    <Frame {...rest} family="Heatmap" reading={reading} data-tone={tone}>
      <div className="tt-Heatmap tt--heatmap" style={{ '--cell': pixels(cell, 4) + 'px', '--tone': `var(--tt-${tone})` } as CSSProperties}>
        <table className="tt-Heatmap" aria-label={label}>
          <thead className="tt-Heatmap">
            <tr className="tt-Heatmap">
              <td className="tt-Heatmap" />
              {columns.map((column, i) =>
                <th key={i} className="tt-Heatmap" scope="col">
                  <span className={every && i % every === 0 ? 'tt-Heatmap' : 'tt-Heatmap tt--unseen'}>{column}</span>
                </th>)}
            </tr>
          </thead>
          <tbody className="tt-Heatmap">
            {rows.map(row =>
              <tr key={row.id} className="tt-Heatmap">
                <th className="tt-Heatmap" scope="row"><span className={labels ? 'tt-Heatmap' : 'tt-Heatmap tt--unseen'}>{row.label}</span></th>
                {columns.map((column, i) => {
                  const value = row.values[i] ?? NaN
                  const known = Number.isFinite(value)
                  const text = known ? format(value) : 'No data'
                  return (
                    <td key={i} className="tt-Heatmap" data-part="cell" data-shade={known ? shade(value) : undefined}
                      title={`${row.label} ${column}: ${text}`}><span className="tt-Heatmap tt--unseen">{text}</span></td>
                  )
                })}
              </tr>)}
          </tbody>
        </table>
        {om && om.key &&
          <div className="tt-Heatmap" data-part="key" aria-hidden="true">
            {format(min)}{shades.map(n => <span key={n} className="tt-Heatmap" data-part="cell" data-shade={n} />)}{format(max)}
          </div>}
      </div>
    </Frame>
  )
}

export default memo(Heatmap)
