import { memo, type ReactNode } from 'react'
import type { Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'

export type TableColumn = Readonly<{ id: string; label: string; align?: 'start' | 'end' }>
export type TableRow = Readonly<{
  id: string
  /** Contents by column id. */
  cells: Readonly<Record<string, ReactNode>>
  tone?: Tone
  /** Accessible name when the row can be selected. The id by default. */
  label?: string
}>
export type TableReading = Readonly<{
  columns: readonly TableColumn[]
  rows: readonly TableRow[]
  selected?: string
}>
export type TableOM = { header?: boolean; rules?: boolean }
export type TableProps = RootProps & Regions<TableReading> & {
  label: string
  columns: readonly TableColumn[]
  rows: readonly TableRow[]
  /** The id of the selected row. */
  selected?: string
  /** Supply this to let people select a row. */
  onSelectedChange?: (id: string) => void
  om?: false | TableOM
}

function Table({ label, columns, rows, selected, onSelectedChange, om = {}, ...rest }: TableProps) {
  const reading: TableReading = { columns, rows, selected }

  return (
    <Frame {...rest} family="Table" reading={reading}>
      <table className={cx('tt-Table', om && om.rules && 'tt--rules', onSelectedChange && 'tt--selectable')} aria-label={label}>
        <thead className={cx('tt-Table', !(om && om.header !== false) && 'tt--unseen')}>
          <tr className="tt-Table">
            {columns.map(column =>
              <th key={column.id} className={cx('tt-Table', column.align === 'end' && 'tt--end')} scope="col">{column.label}</th>)}
          </tr>
        </thead>
        <tbody className="tt-Table">
          {rows.map(row => {
            const on = row.id === selected
            return (
              <tr key={row.id} className={cx('tt-Table', on && 'tt--selected')} data-part="row"
                style={row.tone && { color: `var(--tt-${row.tone})` }}
                onClick={onSelectedChange && (() => onSelectedChange(row.id))}>
                {columns.map((column, i) =>
                  <td key={column.id} className={cx('tt-Table', column.align === 'end' && 'tt--end')}>
                    {/* The row's own handler hears this button too. */}
                    {i === 0 && onSelectedChange
                      ? <button type="button" className="tt-Table" aria-pressed={on} aria-label={'Select ' + (row.label ?? row.id)}>{row.cells[column.id]}</button>
                      : row.cells[column.id]}
                  </td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
    </Frame>
  )
}

export default memo(Table)
