import { memo, useRef, useState, type KeyboardEvent } from 'react'
import type { Regions, RootProps, Tone } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { useBindable } from '../internal/state.js'

export type TreeNode = Readonly<{
  id: string
  label: string
  /** Even an empty list makes this a branch. */
  children?: readonly TreeNode[]
  tone?: Tone
  /** A short reading at the end of the row. */
  note?: string | number
}>
export type TreeReading = Readonly<{
  nodes: readonly TreeNode[]
  selected?: string
  expanded: readonly string[]
  disabled: boolean
}>
export type TreeOM = { guides?: boolean; notes?: boolean }
export type TreeProps = RootProps & Regions<TreeReading> & {
  label: string
  nodes: readonly TreeNode[]
  selected?: string
  onSelectedChange?: (id: string) => void
  /** Ids of the open branches. Without `onExpandedChange` this is only where the tree starts. */
  expanded?: readonly string[]
  onExpandedChange?: (ids: readonly string[]) => void
  disabled?: boolean
  om?: false | TreeOM
}
type Row = { node: TreeNode; depth: number; parent?: string; position: number; size: number }

const none: readonly string[] = []
const sameIds = (a: readonly string[], b: readonly string[]) => a === b || (a.length === b.length && a.every((id, i) => id === b[i]))

function visible(nodes: readonly TreeNode[], open: ReadonlySet<string>, depth = 0, parent?: string): Row[] {
  return nodes.flatMap((node, i) => [
    { node, depth, parent, position: i + 1, size: nodes.length },
    ...node.children && open.has(node.id) ? visible(node.children, open, depth + 1, node.id) : []
  ])
}

function Tree({
  label, nodes, selected, onSelectedChange, expanded = none, onExpandedChange, disabled = false, om, ...rest
}: TreeProps) {
  const [chosen, setChosen] = useBindable(selected, onSelectedChange as ((id: string | undefined) => void) | undefined)
  const [ids, setIds] = useBindable(expanded, onExpandedChange, sameIds)
  const [home, setHome] = useState<string>()
  const root = useRef<HTMLDivElement>(null)
  const open = new Set(ids)
  const rows = visible(nodes, open)
  const reading: TreeReading = { nodes, selected: chosen, expanded: ids, disabled }
  const stop = [home, chosen, rows[0]?.node.id].find(id => id !== undefined && rows.some(row => row.node.id === id))

  function toggle(id: string, show = !open.has(id)) {
    if (show !== open.has(id)) setIds(show ? [...ids, id] : ids.filter(other => other !== id))
  }

  function focus(index: number) {
    const row = rows[index]
    if (!row) return
    setHome(row.node.id)
    const item = root.current?.children[index]
    if (item instanceof HTMLElement) item.focus()
  }

  function choose({ node }: Row) {
    if (disabled) return
    setHome(node.id)
    setChosen(node.id)
    if (node.children) toggle(node.id)
  }

  function key(event: KeyboardEvent, index: number) {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return
    const row = rows[index]
    const { id, children } = row.node
    switch (event.key) {
      case 'ArrowDown': focus(index + 1); break
      case 'ArrowUp': focus(index - 1); break
      case 'Home': focus(0); break
      case 'End': focus(rows.length - 1); break
      case 'ArrowRight':
        if (children && open.has(id)) { if (children.length) focus(index + 1) }
        else if (children) toggle(id, true)
        break
      case 'ArrowLeft':
        if (children && open.has(id)) toggle(id, false)
        else focus(rows.findIndex(other => other.node.id === row.parent))
        break
      case 'Enter': case ' ': choose(row); break
      default: {
        // A letter goes to the next row that starts with it.
        if (event.key.length !== 1) return
        const letter = event.key.toLowerCase()
        const match = (_: unknown, i: number) => rows[(index + 1 + i) % rows.length].node.label.toLowerCase().startsWith(letter)
        const step = rows.findIndex(match)
        if (step < 0) return
        focus((index + 1 + step) % rows.length)
      }
    }
    event.preventDefault()
  }

  return (
    <Frame {...rest} family="Tree" reading={reading}>
      <div ref={root} className={cx('tt-Tree tt--tree', disabled && 'tt--disabled')} role="tree" aria-label={label}
        aria-disabled={disabled || undefined}>
        {rows.map((row, index) => {
          const { node, depth } = row
          const isOpen = node.children && open.has(node.id)
          return (
            <div key={node.id} className={cx('tt-Tree', node.id === chosen && 'tt--selected')} data-part="row" role="treeitem"
              aria-level={depth + 1} aria-posinset={row.position} aria-setsize={row.size}
              aria-selected={node.id === chosen} aria-expanded={isOpen}
              tabIndex={!disabled && node.id === stop ? 0 : -1} style={node.tone && { color: `var(--tt-${node.tone})` }}
              onClick={() => choose(row)} onKeyDown={event => key(event, index)}>
              {Array.from({ length: depth }, (_, i) =>
                <span key={i} className={cx('tt-Tree', !(om === false || om?.guides === false) && 'tt--guide')} data-part="indent" aria-hidden="true" />)}
              <span className={cx('tt-Tree', isOpen && 'tt--open')} data-part={node.children ? 'branch' : 'leaf'} aria-hidden="true" />
              <span className="tt-Tree" data-part="label">{node.label}</span>
              {node.note !== undefined && !(om === false || om?.notes === false) &&
                <span className="tt-Tree" data-part="note">{node.note}</span>}
            </div>
          )
        })}
      </div>
    </Frame>
  )
}

export default memo(Tree)
