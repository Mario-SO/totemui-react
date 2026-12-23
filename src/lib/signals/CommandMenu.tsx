import { memo, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { Face, Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { cx } from '../internal/part.js'
import { useIsomorphicLayoutEffect } from '../internal/state.js'
import Binding from '../readouts/Binding.js'

export type Command = Readonly<{
  id: string
  label: string
  group?: string
  /** More words to find it by. */
  keywords?: string
  /** Shown at the end of the row. Pair it with `useBindings` to make it work. */
  keys?: readonly string[]
  face?: Face
  disabled?: boolean
}>
export type CommandMenuReading = Readonly<{
  query: string
  /** Best match first. */
  matches: readonly Command[]
  active?: Command
  disabled: boolean
}>
export type CommandMenuProps = RootProps & Regions<CommandMenuReading> & {
  label: string
  commands: readonly Command[]
  onSelect?: (id: string) => void
  placeholder?: string
  /** What to show when nothing matches. */
  empty?: string
  /** Visible rows. The rest scroll. */
  rows?: number
  disabled?: boolean
  autoFocus?: boolean
}

/** Places of the matched letters, or nothing. Whole words beat letters scattered along the label. */
function match(label: string, query: string): { score: number; at: readonly number[] } | undefined {
  const text = label.toLowerCase()
  const whole = text.indexOf(query)
  if (whole >= 0) {
    const starts = whole === 0 || /[^\p{L}\d]/u.test(text[whole - 1])
    return { score: (starts ? 300 : 200) - whole, at: Array.from(query, (_, i) => whole + i) }
  }
  const at: number[] = []
  for (const letter of query) {
    if (letter === ' ') continue
    const next = text.indexOf(letter, (at.at(-1) ?? -1) + 1)
    if (next < 0) return
    at.push(next)
  }
  return { score: 100 - (at.at(-1)! - at[0]), at }
}

function search(commands: readonly Command[], query: string) {
  if (!query) return commands.map(command => ({ command, at: [] as readonly number[] }))
  return commands.flatMap(command => {
    const found = match(command.label, query)
    if (found) return [{ command, ...found }]
    return command.keywords?.toLowerCase().includes(query) ? [{ command, score: 0, at: [] as readonly number[] }] : []
  }).sort((a, b) => b.score - a.score)
}

function CommandMenu({
  label, commands, onSelect, placeholder = 'TYPE A COMMAND', empty = 'NO MATCH', rows = 8, disabled = false, autoFocus, ...rest
}: CommandMenuProps) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const needle = query.trim().toLowerCase()
  const found = search(commands, needle)
  // Groups keep their first position. A search ranks across them instead.
  const names = needle ? [undefined] : [...new Set(commands.map(command => command.group))]
  const sections = names.map(name => ({ name, items: needle ? found : found.filter(({ command }) => command.group === name) }))
  const order = sections.flatMap(section => section.items)
  const usable = order.filter(({ command }) => !command.disabled)
  const active = usable[Math.min(index, usable.length - 1)]?.command
  const reading: CommandMenuReading = { query, matches: order.map(({ command }) => command), active, disabled }
  const optionId = (command: Command) => `${id}-${commands.indexOf(command)}`

  function run(command: Command | undefined) {
    if (!command || command.disabled || disabled) return
    setQuery('')
    setIndex(0)
    onSelect?.(command.id)
  }

  function key(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || !usable.length) return
    const at = Math.min(index, usable.length - 1)
    if (event.key === 'ArrowDown') setIndex((at + 1) % usable.length)
    else if (event.key === 'ArrowUp') setIndex((at + usable.length - 1) % usable.length)
    else if (event.key === 'Enter') run(active)
    else return
    event.preventDefault()
  }

  // Scroll the list alone: scrollIntoView would move the page too.
  useIsomorphicLayoutEffect(() => {
    const box = list.current
    const row = box?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!box || !row) return
    const top = row.offsetTop, bottom = top + row.offsetHeight
    if (index === 0) box.scrollTop = 0
    else if (top < box.scrollTop) box.scrollTop = top
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight
  }, [index, query])

  const option = ({ command, at }: typeof order[number]): ReactNode =>
    <div key={command.id} id={optionId(command)} className={cx('tt-CommandMenu', command === active && 'tt--current')} data-part="option"
      role="option" aria-selected={command === active} aria-disabled={command.disabled || undefined}
      onPointerMove={() => { const next = usable.findIndex(item => item.command === command); if (next >= 0) setIndex(next) }}
      onPointerDown={event => event.preventDefault()} onClick={() => run(command)}>
      <span className="tt-CommandMenu" data-part="label">
        {at.length ? Array.from(command.label, (letter, i) => at.includes(i) ? <b key={i} className="tt-CommandMenu">{letter}</b> : letter) : command.label}
      </span>
      {command.keys && <Binding input={command.keys.length > 1 ? 'chord' : 'key'} keys={command.keys} face={command.face ?? 'blue'} />}
    </div>

  return (
    <Frame {...rest} family="CommandMenu" reading={reading}>
      <div className={cx('tt-CommandMenu tt--menu', disabled && 'tt--disabled')}>
        <div className="tt-CommandMenu" data-part="field">
          <span className="tt-CommandMenu" data-part="prompt" aria-hidden="true">&gt;</span>
          <input className="tt-CommandMenu" type="text" role="combobox" aria-label={label} aria-expanded={order.length > 0} aria-autocomplete="list"
            aria-controls={id + '-list'} aria-activedescendant={active && optionId(active)} autoComplete="off" spellCheck={false}
            autoFocus={autoFocus} placeholder={placeholder} disabled={disabled} value={query}
            onChange={event => { setQuery(event.currentTarget.value); setIndex(0) }} onKeyDown={key} />
        </div>
        <div ref={list} id={id + '-list'} className="tt-CommandMenu" data-part="list" role="listbox" aria-label={label}
          style={{ maxHeight: Math.max(1, Math.round(rows)) * 22 }}>
          {sections.map(({ name, items }, i) => name === undefined ? items.map(option)
            : <div key={name} className="tt-CommandMenu" role="group" aria-labelledby={`${id}-group-${i}`}>
                <div id={`${id}-group-${i}`} className="tt-CommandMenu" data-part="group" role="presentation">{name}</div>
                {items.map(option)}
              </div>)}
        </div>
        <div className="tt-CommandMenu" data-part="empty" role="status">{order.length ? '' : empty}</div>
      </div>
    </Frame>
  )
}

export default memo(CommandMenu)
