import { Selector } from 'totemui-react'
import './Choices.css'

export default function Choices({ axis, values, value, onValueChange, disabled = false, columns }: {
  axis: string
  values: readonly string[]
  value: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  columns?: number
}) {
  const options = values.map(id => ({ id, label: id }))
  const cols = columns ?? (values.length > 4 ? 4 : values.length)
  return (
    <div className="demo-Choices choices" data-catalog-axis={axis}>
      <Selector label={axis} options={options} disabled={disabled} columns={cols}
        value={value} onValueChange={onValueChange} />
    </div>
  )
}
