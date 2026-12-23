import { lazy, Suspense, useEffect, useState } from 'react'
import Catalog from './Catalog.js'
import Landing from './landing/Landing.js'

const Templates = lazy(() => import('./templates/Templates.js'))

function readView() {
  return !location.hash ? 'home' : location.hash.startsWith('#template') ? 'templates' : 'catalog'
}

export default function App() {
  const [view, setView] = useState(readView)

  useEffect(() => {
    function navigate() {
      const next = readView()
      if (view !== next) window.scrollTo(0, 0)
      setView(next)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [view])

  return view === 'home' ? <Landing /> : view === 'templates' ? <Suspense><Templates /></Suspense> : <Catalog />
}
