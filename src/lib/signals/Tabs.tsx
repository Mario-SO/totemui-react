import { memo, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { useBindable } from '../internal/state.js'

export type TabItem = Readonly<{
  id: string
  label: string
  /** A number after the label, such as unread items. */
  count?: number
  disabled?: boolean
}>
export type TabsReading = Readonly<{ tabs: readonly TabItem[]; value: string; selected?: TabItem; disabled: boolean }>
export type TabsProps = RootProps & Regions<TabsReading> & {
  label: string
  tabs: readonly TabItem[]
  value: string
  onValueChange?: (id: string) => void
  disabled?: boolean
  /** The selected tab's content. */
  children?: ReactNode
}

function Tabs({ label, tabs, value, onValueChange, disabled = false, children, ...rest }: TabsProps) {
  const [current, setValue] = useBindable(value, onValueChange)
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const selected = tabs.find(tab => tab.id === current)
  const reading: TabsReading = { tabs, value: current, selected, disabled }
  const open = tabs.filter(tab => !tab.disabled)
  // One tab stop, even when the value names no tab or a disabled one.
  const stop = selected && !selected.disabled ? selected.id : open[0]?.id
  const filled = children != null && typeof children !== 'boolean'

  function key(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || !open.length) return
    const at = open.findIndex(tab => tab.id === stop)
    const next = event.key === 'ArrowRight' ? at + 1 : event.key === 'ArrowLeft' ? at - 1
      : event.key === 'Home' ? 0 : event.key === 'End' ? open.length - 1 : undefined
    if (next === undefined) return
    event.preventDefault()
    const tab = open[(next + open.length) % open.length]
    setValue(tab.id)
    list.current?.querySelectorAll('button')[tabs.indexOf(tab)]?.focus()
  }

  return (
    <Frame {...rest} family="Tabs" reading={reading}>
      <div className="tt-Tabs tt--tabs">
        <div ref={list} className="tt-Tabs" data-part="list" role="tablist" aria-label={label} onKeyDown={key}>
          {tabs.map((tab, i) =>
            <button key={tab.id} type="button" className="tt-Tabs" data-part="tab" role="tab" id={`${id}-${i}`}
              aria-selected={tab.id === current} aria-controls={filled && tab.id === current ? id + '-panel' : undefined}
              tabIndex={tab.id === stop ? 0 : -1} disabled={disabled || tab.disabled}
              onClick={() => setValue(tab.id)}>
              {tab.label}
              {tab.count !== undefined && <span className="tt-Tabs" data-part="count">{tab.count}</span>}
            </button>)}
        </div>
        {filled &&
          <div className="tt-Tabs" data-part="panel" role="tabpanel" id={id + '-panel'} tabIndex={0}
            aria-labelledby={selected && `${id}-${tabs.indexOf(selected)}`}>{children}</div>}
      </div>
    </Frame>
  )
}

export default memo(Tabs)
