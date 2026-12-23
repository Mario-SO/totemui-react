import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'totemui-react/theme.css'
import Fixtures from './Fixtures.js'

createRoot(document.querySelector('main')!).render(<StrictMode><Fixtures /></StrictMode>)
