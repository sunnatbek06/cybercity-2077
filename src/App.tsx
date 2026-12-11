import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, Radio, Grid2X2, ScanLine, SkipForward } from 'lucide-react'
import { asset } from './data/districts'
import { Header } from './components/Header'
import { DistrictDock } from './components/DistrictDock'
import { CityHud, DiscoveryNotice } from './components/Hud'
import { Panels } from './components/Panels'
import { useCity } from './lib/store'
import { playCue, syncAudioVisibility } from './lib/audio'

const importWorld = () => import('./city/World')
const LazyWorld = lazy(importWorld)

class WorldBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  componentDidCatch() { this.props.onError() }

  render() { return this.state.failed ? null : this.props.children }
}

function hasWebGL() {
  try {
    const probe = document.createElement('canvas').getContext('webgl2')
    if (!probe) return false
    probe.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

const bootSteps = [
  'INITIALIZING CITY NETWORK…',
  'CONNECTING DISTRICT SERVERS…',
  'CALIBRATING NAVIGATION…',
  'ESTABLISHING NEURAL LINK…',
]

function BootSequence({ progress, onSkip }: { progress: number; onSkip: () => void }) {
  return (
    <section className="boot-sequence glass" aria-labelledby="boot-title">
      <div className="boot-visual" aria-hidden="true">
        <span /><span /><span /><Radio size={25} />
      </div>
      <h2 id="boot-title">Cybercity Systems</h2>
      <div className="boot-progress"><progress aria-label="City asset loading" max={100} value={progress} /><span>{progress}%</span></div>
      <ol>{bootSteps.map((step, index) => <li className={progress >= (index + 1) * 25 ? 'boot-step--complete' : ''} key={step}>{step}</li>)}</ol>
      <button className="text-button" onClick={onSkip}>Skip boot <SkipForward size={13} /></button>
    </section>
  )
}

export default function App() {
  const stage = useRef<HTMLElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [canRender, setCanRender] = useState(false)
  const [posterReady, setPosterReady] = useState(false)
  const [moduleReady, setModuleReady] = useState(false)
  const phase = useCity(state => state.phase)
  const worldStatus = useCity(state => state.worldStatus)
  const bootSkipped = useCity(state => state.bootSkipped)
  const reduced = useCity(state => state.reduced)
  const motion = useCity(state => state.settings.motion)
  const weather = useCity(state => state.settings.weather)
  const enter = useCity(state => state.enter)
  const skipCinematic = useCity(state => state.skipCinematic)
  const setPanel = useCity(state => state.setPanel)
  const setUnavailable = useCity(state => state.setUnavailable)
  const skipBoot = useCity(state => state.skipBoot)
  const fallback = worldStatus === 'unavailable'
  const bootProgress = 25 + (posterReady ? 25 : 0) + (moduleReady ? 25 : 0) + (worldStatus === 'ready' ? 25 : 0)

  useEffect(() => {
    let active = true
    if (hasWebGL()) {
      void importWorld().then(() => {
        if (active) {
          setModuleReady(true)
          setCanRender(true)
        }
      }).catch(() => { if (active) setUnavailable() })
    } else setUnavailable()

    const escape = (event: KeyboardEvent) => {
      const state = useCity.getState()
      if (event.key !== 'Escape' || state.panel) return
      if (state.phase === 'cinematic') skipCinematic()
      else if (state.phase === 'explore' && state.mode !== 'overview' && !document.pointerLockElement) state.setMode('overview')
    }
    document.addEventListener('keydown', escape)
    document.addEventListener('visibilitychange', syncAudioVisibility)
    return () => {
      active = false
      document.removeEventListener('keydown', escape)
      document.removeEventListener('visibilitychange', syncAudioVisibility)
    }
  }, [setUnavailable, skipCinematic])

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      useCity.getState().setReduced(motion === 'reduce' || media.matches)
      if (useCity.getState().reduced) skipCinematic()
    }
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [motion, skipCinematic])

  useEffect(() => {
    if (!bootSkipped && bootProgress > 25) playCue(bootProgress === 100 ? 'discovery' : 'click')
  }, [bootProgress, bootSkipped])

  const active = phase !== 'welcome' && worldStatus === 'ready'
  const stillBooting = !fallback && !bootSkipped && bootProgress < 100 && phase === 'welcome'

  return (
    <div className="app" data-reduced={reduced} data-world={worldStatus} data-phase={phase}>
      <a href="#district-dock-title" className="skip-link">Skip to technology districts</a>
      <Header />
      <main>
        <section className={`city-stage city-stage--${phase} city-stage--${weather}`} ref={stage} aria-label="Cybercity simulation">
          <picture className={`arrival-picture ${active ? 'arrival-picture--hide' : ''}`} aria-hidden="true">
            <source media="(max-width: 780px)" srcSet={asset('city-arrival-small.webp')} />
            <img src={asset('city-arrival.webp')} alt="" fetchPriority="high" onLoad={() => setPosterReady(true)} onError={() => setPosterReady(true)} />
          </picture>
          <div className={`scene-viewport ${active ? 'scene-viewport--active' : ''}`} ref={viewport}
            tabIndex={active ? 0 : undefined} aria-label={active ? 'Interactive 3D city' : undefined}>
            {canRender && !fallback && (
              <WorldBoundary onError={setUnavailable}>
                <Suspense fallback={null}><LazyWorld /></Suspense>
              </WorldBoundary>
            )}
          </div>
          <div className="stage-shade" aria-hidden="true" />
          <div className="stage-frame" aria-hidden="true" />
          {phase === 'welcome' && (
            <section className="arrival-copy" aria-labelledby="arrival-title">
              <div className="arrival-kicker"><span className="status-dot" />{fallback ? 'CITY DIRECTORY AVAILABLE' : bootProgress === 100 ? 'CITY ACCESS GRANTED' : 'CITY ACCESS TERMINAL'}</div>
              <h1 id="arrival-title">CYBERCITY <span>2077</span></h1>
              <p className="arrival-subtitle">Explore the world of tomorrow</p>
              <p className="arrival-tagline">The future isn't coming. You're already inside it.</p>
              <div className="arrival-actions">
                <button className="primary-button" onClick={() => { playCue(); enter(); if (!fallback) viewport.current?.focus() }}>
                  {fallback ? <Grid2X2 size={18} /> : <ScanLine size={18} />}
                  {fallback ? 'Explore districts' : 'Enter city'} <ArrowRight size={17} />
                </button>
                {!fallback && <button className="secondary-button" onClick={() => { playCue(); setPanel('districts') }}>
                  <Grid2X2 size={16} /> City directory
                </button>}
              </div>
              {fallback && <p className="fallback-note" role="status">3D is unavailable. The directory and all eight labs are ready to explore.</p>}
            </section>
          )}
          {stillBooting && <BootSequence progress={bootProgress} onSkip={skipBoot} />}
          {phase === 'cinematic' ? (
            <div className="cinematic-bar">
              <div><span className="status-dot" /><span>{active ? 'Approaching Central Plaza' : 'Preparing the 3D city'}</span></div>
              <button className="secondary-button" onClick={skipCinematic}><SkipForward size={16} /> Skip cinematic</button>
            </div>
          ) : <CityHud stage={stage} />}
          {phase === 'explore' && !active && <div className="city-preparing glass" role="status">Preparing the 3D city…</div>}
          <DiscoveryNotice />
          <Panels />
        </section>
        <DistrictDock />
      </main>
      <footer className="site-footer"><span>CYBERCITY 2077</span><span>Fictional city · Real technology</span></footer>
    </div>
  )
}
