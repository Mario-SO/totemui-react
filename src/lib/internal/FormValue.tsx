import { useRef } from 'react'
import { useFormReset } from './state.js'

/** Submit a custom control's value with its form, and follow the form's reset. */
export default function FormValue({ name, form, value, disabled, onReset }: {
  name: string
  form?: string
  /** Leave undefined to submit nothing, as an unchecked checkbox does. */
  value: string | number | undefined
  disabled: boolean
  onReset: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  useFormReset(input, onReset)
  return <input ref={input} type="hidden" name={name} form={form} value={value ?? ''}
    disabled={disabled || value === undefined} />
}
