import { memo, type ReactNode } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { levels, type LogLevel } from '../internal/levels.js'
import Button from '../signals/Button.js'

export type AlertReading = Readonly<{ title: string; level: LogLevel }>
export type AlertProps = RootProps & Regions<AlertReading> & {
  title: string
  level?: LogLevel
  children?: ReactNode
  /** A button or link after the message. */
  action?: ReactNode
  /** Supply this to show a close button. */
  onDismiss?: () => void
}

/** Errors interrupt a screen reader. The other levels wait their turn. */
function Alert({ title, level = 'info', children, action, onDismiss, ...rest }: AlertProps) {
  const reading: AlertReading = { title, level }
  const { tone, word } = levels[level]

  return (
    <Frame {...rest} family="Alert" reading={reading} data-level={level}>
      <div className="tt-Alert tt--alert" role={level === 'error' ? 'alert' : 'status'} style={{ borderColor: `var(--tt-${tone})` }}>
        <span className="tt-Alert" data-part="level" style={{ background: `var(--tt-${tone})` }}>{word}</span>
        <div className="tt-Alert" data-part="message">
          <div className="tt-Alert" data-part="title">{title}</div>
          {children != null && <div className="tt-Alert" data-part="content">{children}</div>}
        </div>
        {action != null && <div className="tt-Alert" data-part="action">{action}</div>}
        {onDismiss && <Button action="×" aria-label={'Dismiss ' + title} onClick={onDismiss} />}
      </div>
    </Frame>
  )
}

export default memo(Alert)
