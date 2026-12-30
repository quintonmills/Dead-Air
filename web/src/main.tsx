import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Game, type Telemetry } from './scene'
import './style.css'

const initial: Telemetry = { alive: 60000, kills: 0, step: 0, fps: 0, size: 0 }

function App() {
  const mount = useRef<HTMLDivElement>(null)
  const game = useRef<Game | null>(null)
  const gunnerSetting = useRef(true)
  const endlessSetting = useRef(false)
  const [stats, setStats] = useState(initial)
  const [gunner, setGunner] = useState(true)
  const [endless, setEndless] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!mount.current) return
    let active = true
    let current: Game | null = null
    Game.create(mount.current, stats => { if (active) setStats(stats) })
      .then(instance => {
        if (!active) instance.dispose()
        else {
          current = instance
          instance.setGunner(gunnerSetting.current)
          instance.setEndless(endlessSetting.current)
          game.current = instance
        }
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : String(reason)) })
    return () => { active = false; current?.dispose(); game.current = null }
  }, [])

  return <main>
    <div ref={mount} className="game" />
    <div className="vignette" />
    <header>
      <div className="brand"><div className="brand-mark">✦</div><div><b>DEAD AIR</b><span>NIGHTFALL PROTOCOL</span></div></div>
      <div className="mission"><i /> OPERATION NIGHTFALL <span>/</span> TOWN SQUARE</div>
      <div className="live"><i /> LIVE SIMULATION</div>
    </header>
    <section className="telemetry">
      <div className="metric primary"><span>INFECTED REMAINING</span><strong>{stats.alive.toLocaleString()}</strong><small><i /> ACTIVE HOSTILES</small></div>
      <div className="divider" />
      <div className="metric"><span>ELIMINATED</span><strong>{stats.kills.toLocaleString()}</strong><small>CONFIRMED</small></div>
      <div className="divider" />
      <div className="metric technical"><span>SIMULATION</span><strong>{stats.step.toFixed(2)}<em> ms</em></strong><small>BLOOD WASM STEP</small></div>
      <div className="metric technical"><span>PERFORMANCE</span><strong>{stats.fps}<em> fps</em></strong><small>RENDER RATE</small></div>
      <div className="metric technical"><span>ENGINE SIZE</span><strong>{stats.size.toFixed(1)}<em> kb</em></strong><small>WASM BUNDLE</small></div>
    </section>
    <div className="side-label"><span>SECTOR 07</span><b>THE OLD TOWN</b><small>EUROPEAN QUARANTINE ZONE</small></div>
    <div className="reticle"><div /><span /></div>
    <div className="bottom">
      <div className="controls">
        <button onClick={() => { const next = !gunner; gunnerSetting.current = next; setGunner(next); game.current?.setGunner(next) }}><span>◉</span><div><small>CAMERA VIEW</small><b>{gunner ? 'DOOR GUNNER' : 'ORBIT CHASE'}</b></div><i>↻</i></button>
        <button onClick={() => game.current?.reset()}><span>⟳</span><div><small>REDEPLOY</small><b>RESET HORDE</b></div></button>
        <button onClick={() => { const next = !endless; endlessSetting.current = next; setEndless(next); game.current?.setEndless(next) }}><span>∞</span><div><small>ENDLESS WAVE</small><b>{endless ? 'ENABLED' : 'DISABLED'}</b></div><i className={endless ? 'on' : ''}>●</i></button>
      </div>
      <div className="help"><div><kbd>HOLD LMB</kbd> MINIGUN</div><div><kbd>RMB</kbd> OR <kbd>SPACE</kbd> ROCKET</div><div><kbd>MOVE MOUSE</kbd> AIM</div></div>
    </div>
    <div className="footer-note">BLOOD × WEBASSEMBLY <span> / </span> 60,000 ENTITY SIMULATION</div>
    {error && <div className="error"><strong>SIMULATION UNAVAILABLE</strong><p>{error}</p><small>Run npm run build:wasm before starting the development server.</small></div>}
  </main>
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
