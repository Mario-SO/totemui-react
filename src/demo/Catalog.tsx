import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Button, Label, Marker, Value } from 'totemui-react'
import Fps from './Fps.js'
import HelperSpecimens from './HelperSpecimens.js'
import ParallaxTrial from './ParallaxTrial.js'
import ReadoutSpecimens from './ReadoutSpecimens.js'
import Recipes from './Recipes.js'
import SignalSpecimens from './SignalSpecimens.js'
import { clock } from './motion.js'
import { entryHref, helpers, parseCatalogHash, readouts, signals, type CatalogEntry } from './registry.js'
import { useSharedCatalog } from './shared.js'
import './Catalog.css'

export default function Catalog() {
  const shared = useSharedCatalog()
  const [route, setRoute] = useState(() => parseCatalogHash(typeof location === 'undefined' ? '' : location.hash))
  const [zoom, setZoom] = useState(1)
  const [resetCount, setResetCount] = useState(0)
  const [localReset, setLocalReset] = useState<Record<string, number>>({})
  const [indexOpen, setIndexOpen] = useState(false)
  const nav = useRef<HTMLElement>(null)

  function reset() {
    clock.fps = 15
    shared.resetAll()
    setResetCount(count => count + 1)
    setZoom(1)
  }

  function resetOne(id: string) {
    shared.resetLinked(id)
    setLocalReset(counts => ({ ...counts, [id]: (counts[id] ?? 0) + 1 }))
  }

  function onNavKey(event: KeyboardEvent) {
    if (!nav.current) return
    const links = Array.from(nav.current.querySelectorAll<HTMLAnchorElement>('a[data-catalog-entry], a[data-catalog-recipes]'))
    const index = links.indexOf(document.activeElement as HTMLAnchorElement)
    if (index < 0) return
    let next = index
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = Math.min(links.length - 1, index + 1)
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = Math.max(0, index - 1)
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = links.length - 1
    else return
    event.preventDefault()
    links[next].focus()
    links[next].scrollIntoView({ block: 'nearest' })
  }

  useEffect(() => {
    function onHash() {
      // A new object each time, so returning to the same entry reveals it again.
      setRoute(parseCatalogHash(location.hash))
      setZoom(1)
    }
    addEventListener('hashchange', onHash)
    addEventListener('popstate', onHash)
    return () => {
      removeEventListener('hashchange', onHash)
      removeEventListener('popstate', onHash)
    }
  }, [])

  useLayoutEffect(() => {
    if (!location.hash || location.hash === '#catalog') return
    if (route.view === 'catalog') {
      document.getElementById('component-' + route.id)?.scrollIntoView({ block: 'start', behavior: 'auto' })
    } else if (route.anchor) {
      document.getElementById(route.anchor)?.scrollIntoView({ block: 'start' })
    }
  }, [route])

  const links = (entries: readonly CatalogEntry[]) => entries.map(item =>
    <a
      key={item.id}
      className="demo-Catalog"
      href={entryHref(item.id)}
      data-catalog-entry={item.id}
      data-catalog-stream={item.stream}
      data-catalog-export={item.exportName}
      aria-current={route.view === 'catalog' && route.id === item.id ? 'page' : undefined}
      onKeyDown={onNavKey}
    >
      <span className="demo-Catalog">{item.name}</span>
      <span className="demo-Catalog code">{item.code}</span>
    </a>)

  const grid = (entries: readonly CatalogEntry[]) =>
    <div className="demo-Catalog catalog-grid">
      {entries.map(item =>
        <section
          key={item.id}
          id={'component-' + item.id}
          className="demo-Catalog entry-block"
          data-catalog-specimen={item.exportName}
          data-catalog-span={item.span ?? 1}
          aria-label={item.name}
        >
          <div className="demo-Catalog heading">
            <h3 className="demo-Catalog">{item.name} <span className="demo-Catalog code">{item.code}</span></h3>
            <Button action="RESET" aria-label={'Reset ' + item.name} onClick={() => resetOne(item.id)} />
          </div>
          {item.stream === 'signal'
            ? <SignalSpecimens key={localReset[item.id] ?? 0} family={item.exportName} shared={shared} />
            : item.stream === 'readout'
              ? <ReadoutSpecimens key={localReset[item.id] ?? 0} family={item.exportName} shared={shared} />
              : <HelperSpecimens key={localReset[item.id] ?? 0} family={item.exportName} />}
        </section>)}
    </div>

  return (
    <main className="demo-Catalog">
      <header className="demo-Catalog">
        <h1 className="demo-Catalog"><a className="demo-Catalog" href="/" aria-label="TOTEMui home"><Value value="TOTEMui" /></a></h1>
        <div className="demo-Catalog legend" aria-hidden="true">
          <Marker shape="cross" tone="blue" /><Marker shape="rise" tone="green" />
          <Marker shape="diamond" tone="red" /><Marker shape="outline" />
        </div>
        <div className="demo-Catalog views">
          <a href="#component/btn" className={'demo-Catalog' + (route.view === 'catalog' ? ' current' : '')}>CATALOG</a>
          <a href="#recipes" data-catalog-recipes="" className={'demo-Catalog' + (route.view === 'recipes' ? ' current' : '')}>RECIPES</a>
          <a className="demo-Catalog" href="#templates">TEMPLATES</a>
          <a href="#parallax" className={'demo-Catalog' + (route.view === 'parallax' ? ' current' : '')}>PARALLAX</a>
          <a className="demo-Catalog" href="https://www.figma.com/design/tuosG9NRmJjFBGFJ4oTAMQ" rel="noopener">FIGMA</a>
          <a className="demo-Catalog" href="https://github.com/Mario-SO/totemui-react" rel="noopener">GITHUB</a>
        </div>
        {route.view === 'catalog' &&
          <Button className="zoom" action={zoom + '×'} aria-label={zoom + '× Preview magnification'} onClick={() => setZoom(3 - zoom)} />}
        <Fps label="Catalog motion FPS" />
        <Button className="reset" action="RESET" aria-label="Reset catalog" onClick={reset} />
      </header>

      <div className="demo-Catalog layout">
        <nav className={'demo-Catalog index' + (indexOpen ? ' open' : '')} ref={nav} aria-label="Catalog">
          <Button className="index-toggle" action={indexOpen ? 'INDEX −' : 'INDEX +'} aria-expanded={indexOpen}
            aria-label="Catalog index" onClick={() => setIndexOpen(!indexOpen)} />
          <p className="demo-Catalog group">SIGNALS <span className="demo-Catalog">{signals.length}</span></p>
          {links(signals)}
          <p className="demo-Catalog group">READOUTS <span className="demo-Catalog">{readouts.length}</span></p>
          {links(readouts)}
          <p className="demo-Catalog group">HELPERS <span className="demo-Catalog">{helpers.length}</span></p>
          {links(helpers)}
          <p className="demo-Catalog group">COMPOSITIONS</p>
          <a className="demo-Catalog" href="#recipes" data-catalog-recipes="" onKeyDown={onNavKey}
            aria-current={route.view === 'recipes' ? 'page' : undefined}>Recipes</a>
          <a className="demo-Catalog" href="#parallax" onKeyDown={onNavKey}
            aria-current={route.view === 'parallax' ? 'page' : undefined}>Parallax</a>
          <a className="demo-Catalog" href="#templates" onKeyDown={onNavKey}>Templates</a>
        </nav>

        <div className="demo-Catalog stage">
          {route.view === 'parallax' ? <ParallaxTrial />
            : route.view === 'recipes' ?
              <section className="demo-Catalog focus" aria-label="Recipes">
                <div className="demo-Catalog heading">
                  <h2 className="demo-Catalog"><Label text="RECIPES" tone="green" om={{ rule: true }} /></h2>
                </div>
                <Recipes key={resetCount} resetCount={resetCount} anchor={route.anchor} />
              </section>
              : <div key={resetCount} className={'demo-Catalog specimens' + (zoom === 2 ? ' enlarged' : '')}>
                  <h2 className="demo-Catalog stream"><Label text="SIGNALS" tone="blue" om={{ rule: true }} /></h2>
                  {grid(signals)}
                  <h2 className="demo-Catalog stream"><Label text="READOUTS" tone="green" om={{ rule: true }} /></h2>
                  {grid(readouts)}
                  <h2 className="demo-Catalog stream"><Label text="HELPERS" tone="pink" om={{ rule: true }} /></h2>
                  {grid(helpers)}
                </div>}
        </div>
      </div>
    </main>
  )
}
