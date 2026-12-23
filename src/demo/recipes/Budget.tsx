import { Counter, Meter } from 'totemui-react'
import './Budget.css'

export default function Budget({ used, total, warning = 0.85 }: { used: number; total: number; warning?: number }) {
  return (
    <div className="demo-Budget budget">
      <Counter current={used} total={total} om={{ remaining: true }} />
      {total > 0 && <Meter aria-label="Budget used" value={100 * used / total} om={{ threshold: 100 * warning }} />}
    </div>
  )
}
