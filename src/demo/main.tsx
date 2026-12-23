import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { inject } from '@vercel/analytics'
import 'totemui-react/theme.css'
import App from './App.js'

if (import.meta.env.PROD) inject()

const root = createRoot(document.getElementById('app')!)
if (new URLSearchParams(location.search).get('example') === 'board') {
  import('./instrument/Board.js').then(({ default: Board }) => root.render(<Board />))
} else {
  // Render before the page finishes loading, so the browser can scroll to the hash.
  flushSync(() => root.render(<App />))
}
