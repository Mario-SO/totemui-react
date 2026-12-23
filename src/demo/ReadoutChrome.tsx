import { useState, type ReactNode } from 'react'
import { Button, OptionRow } from 'totemui-react'
import './ReadoutChrome.css'

export default function ReadoutChrome({ omKeys = [], om = {}, onOmChange, children }: {
  omKeys?: readonly string[]
  om?: Record<string, boolean>
  onOmChange?: (om: Record<string, boolean>) => void
  children?: ReactNode
}) {
  const [expanded, setExpanded] = useState(false)

  if (!omKeys.length) return null
  return (
    <div className="demo-ReadoutChrome chrome">
      <Button className="om" action={expanded ? 'OM −' : 'OM +'} aria-label={(expanded ? 'OM −' : 'OM +') + ' Optionally maximal settings'}
        aria-expanded={expanded} onClick={() => setExpanded(!expanded)} />
      {expanded &&
        <div className="demo-ReadoutChrome options">
          {omKeys.map(key =>
            <OptionRow key={key} name={key.toUpperCase()} selected={!!om[key]}
              onSelectedChange={show => onOmChange?.({ ...om, [key]: show })} />)}
          {children}
        </div>}
    </div>
  )
}
