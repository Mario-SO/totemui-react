import { memo, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { Regions, RootProps } from '../types.js'
import Frame from '../internal/Frame.js'
import { useBindable, useIsomorphicLayoutEffect } from '../internal/state.js'

export type DialogReading = Readonly<{ title: string; open: boolean; tone: 'neutral' | 'danger' }>
export type DialogProps = RootProps & Regions<DialogReading> & {
  title: string
  open: boolean
  /** Hears Escape, the close button and a press outside. */
  onOpenChange?: (open: boolean) => void
  tone?: DialogReading['tone']
  /** Buttons along the bottom. */
  actions?: ReactNode
  /** Mounted while the dialog is open. */
  children?: ReactNode
}

/** A native modal: it traps focus, gives it back on close and covers everything else. */
function Dialog({ title, open, onOpenChange, tone = 'neutral', actions, children, id, ...rest }: DialogProps) {
  const [shown, setShown] = useBindable(open, onOpenChange)
  const dialog = useRef<HTMLDialogElement>(null)
  // Content mounts into the open dialog. Any earlier, and the browser ignores its autoFocus.
  const [opened, setOpened] = useState(false)
  const pressedOutside = useRef(false)
  const heading = useId()
  const reading: DialogReading = { title, open: shown, tone }

  useIsomorphicLayoutEffect(() => {
    const node = dialog.current
    if (!node) return
    if (shown && !node.open) node.showModal()
    else if (!shown && node.open) node.close()
    setOpened(shown)
  }, [shown])

  function outside(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return false
    const box = event.currentTarget.getBoundingClientRect()
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
  }

  return (
    <dialog ref={dialog} id={id} className="tt-Dialog" aria-labelledby={heading}
      onCancel={event => {
        // A file picker inside also cancels.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        setShown(false)
      }}
      onClose={event => { if (event.target === event.currentTarget) setShown(false) }}
      onPointerDown={event => { pressedOutside.current = outside(event) }}
      // Closing on the press itself would let the rest of the click move focus on the page behind.
      onClick={event => { if (pressedOutside.current && outside(event)) setShown(false) }}>
      <Frame {...rest} family="Dialog" reading={reading} data-tone={tone}>
        <div className="tt-Dialog tt--dialog">
          <div className="tt-Dialog" data-part="title">
            <h2 id={heading} className="tt-Dialog">{title}</h2>
            <button type="button" className="tt-Dialog" aria-label="Close" onClick={() => setShown(false)}>×</button>
          </div>
          {shown && opened && children != null && <div className="tt-Dialog" data-part="content">{children}</div>}
          {shown && opened && actions != null && <div className="tt-Dialog" data-part="actions">{actions}</div>}
        </div>
      </Frame>
    </dialog>
  )
}

export default memo(Dialog)
