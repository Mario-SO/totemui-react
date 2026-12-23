import { useEffect, useState } from 'react'
import { Controls, FaceKeys, Header, Live, WheelSelector, WheelSlot } from 'totemui-react'
import Tracking from './Tracking.js'
import Scanner from './Scanner.js'
import Channel from './Channel.js'
import { directions, keys } from './data.js'
import './Board.css'

export default function Board() {
  const [slot, setSlot] = useState(3)
  const selected = directions[slot - 1]

  useEffect(() => { document.title = 'TOTEMUI / BOARD' }, [])

  return (
    <main className="demo-Board" id="board">
      <header className="demo-Board row">
        <h1 className="demo-Board">{'TOTEMUI  /  BOARD'}</h1>
        <div className="demo-Board edition">
          <span className="demo-Board">{'01   INSTRUMENT     /     FACE'}</span>
          {['blue', 'green', 'red', 'pink'].map(tone =>
            <i key={tone} className="demo-Board" style={{ background: `var(--tt-${tone})` }} />)}
        </div>
      </header>
      <div className="demo-Board rule" />
      <div className="demo-Board row settings">
        <Header title="TOTEMUI" om={{ keys: { keys }, status: 'READY    /    RUN 04', readouts: { simulation: 15, motion: 14 } }} />
        <Controls layout="inline" palette="GLACIER" motion="15 FPS" variants="PX 5" />
      </div>
      <div className="demo-Board panels">
        <section className="demo-Board" aria-label="Idea wheel">
          <div className="demo-Board row"><h2 className="demo-Board">{'01  IDEA WHEEL'}</h2><span className="demo-Board">8 SLOTS</span></div>
          <div className="demo-Board sample"><WheelSelector label="Idea direction" items={directions} value={directions[slot - 1].id}
          onValueChange={id => setSlot(directions.findIndex(item => item.id === id) + 1)} /></div>
        </section>
        <section className="demo-Board" aria-label="Scope">
          <div className="demo-Board row"><h2 className="demo-Board">{'02  SCOPE'}</h2><span className="demo-Board">5 TARGETS</span></div>
          <div className="demo-Board sample"><Tracking angle={0} /></div>
        </section>
        <section className="demo-Board history" aria-label="Scanner">
          <div className="demo-Board row"><h2 className="demo-Board">{'03  SCANNER'}</h2><Live state="live" /></div>
          <div className="demo-Board sample"><Scanner /></div>
        </section>
        <section className="demo-Board signal" aria-label="Signal">
          <div className="demo-Board row"><h2 className="demo-Board">{'04  SIGNAL'}</h2><span className="demo-Board">CH 03</span></div>
          <div className="demo-Board sample"><Channel /></div>
        </section>
      </div>
      <footer className="demo-Board row">
        <FaceKeys title="TOTEMUI" keys={keys} />
        <div className="demo-Board selection"><span className="demo-Board">SELECTED</span><WheelSlot label={selected.label} /></div>
      </footer>
    </main>
  )
}
