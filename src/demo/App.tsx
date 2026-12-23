import { useEffect, useState } from 'react'
import Catalog from './Catalog.js'
import Landing from './landing/Landing.js'

export default function App() {
  const [home, setHome] = useState(() => !location.hash)

  useEffect(() => {
    function navigate() {
      const next = !location.hash
      if (home !== next) window.scrollTo(0, 0)
      setHome(next)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [home])

  return home ? <Landing /> : <Catalog />
}
