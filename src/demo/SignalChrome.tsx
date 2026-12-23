import { useState, type ReactNode } from 'react'
import { Button, OptionRow, Switch, type SwitchReading } from 'totemui-react'
import './SignalChrome.css'

const settingLabel = (r: SwitchReading) => <span className="demo-SignalChrome muted">{r.label}</span>

export default function SignalChrome({
  disabled, onDisabledChange, omKeys = [], om = {}, onOmChange, idPrefix = 'signal', children
}: {
  disabled: boolean
  onDisabledChange?: (disabled: boolean) => void
  omKeys?: readonly string[]
  om?: Record<string, boolean>
  onOmChange?: (om: Record<string, boolean>) => void
  idPrefix?: string
  children?: ReactNode
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="demo-SignalChrome chrome">
      <Switch id={idPrefix + '-DISABLED'} label="DISABLED" checked={disabled} onCheckedChange={onDisabledChange}
        leading={settingLabel} om={{ state: true }} />
      {omKeys.length > 0 && <>
        <Button className="om" action={expanded ? 'OM −' : 'OM +'} aria-label={(expanded ? 'OM −' : 'OM +') + ' Optionally maximal settings'}
          aria-expanded={expanded} onClick={() => setExpanded(!expanded)} />
        {expanded &&
          <div className="demo-SignalChrome options">
            {omKeys.map(key =>
              <OptionRow key={key} name={key.toUpperCase()} selected={!!om[key]}
                onSelectedChange={show => onOmChange?.({ ...om, [key]: show })} />)}
            {children}
          </div>}
      </>}
    </div>
  )
}
