import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, AudioLines, ChevronDown, CloudMoon,
  CloudRain, Compass, Crosshair, Footprints, LocateFixed, MapPin, Maximize, Minimize, Radio,
  RotateCcw, ScanLine, Sunset, Trophy,
} from 'lucide-react'
import { modeLabels, navigationModes, simulationTime, weatherLabels, weatherModes } from '../data/config'
import type { NavigationMode, Weather } from '../data/config'
import { districtById, districts } from '../data/districts'
import { explorationPercent } from '../lib/progress'
import { useCity } from '../lib/store'
import { setTouchMovement } from '../lib/movement'
import type { MoveAction } from '../lib/movement'
import { DistrictIcon, districtTint } from './identity'
import { Minimap } from './Minimap'
import { playCue } from '../lib/audio'

const modeIcons = { overview: Compass, street: Footprints, drone: Crosshair }
const weatherIcons = { night: CloudMoon, rain: CloudRain, sunset: Sunset }

export function SystemReadout() {
  const weather = useCity(state => state.settings.weather)
  const audio = useCity(state => state.audio)
  const showFps = useCity(state => state.settings.showFps)
  const fps = useCity(state => state.fps)
  const WeatherIcon = weatherIcons[weather]
  return (
    <div className="system-readout" aria-label="Simulation status">
      <span><span className="readout-caption">SIM TIME</span> {weather === 'sunset' ? '18:42' : simulationTime}</span>
      <span><WeatherIcon size={14} /> {weatherLabels[weather]}</span>
      <span title={`Audio ${audio}`}><AudioLines size={13} /> {audio === 'on' ? 'Audio on' : 'Muted'}</span>
      {showFps && <span>{fps === null ? 'FPS —' : `${fps} FPS`}</span>}
    </div>
  )
}

function CityIntelligence() {
  const selected = useCity(state => state.selected)
  const nearby = useCity(state => state.pose.nearby)
  const progress = useCity(state => state.progress)
  const openDistrict = useCity(state => state.openDistrict)
  const setPanel = useCity(state => state.setPanel)
  const freeMovement = useCity(state => state.phase === 'explore' && state.mode !== 'overview')
  const playerX = useCity(state => freeMovement ? Math.round(state.pose.x / 8) * 8 : 0)
  const playerZ = useCity(state => freeMovement ? Math.round(state.pose.z / 8) * 8 : 0)
  const location = nearby ?? selected
  const anchor = location ? districtById[location].position : [playerX, playerZ]
  const distance = ({ position }: typeof districts[number]) => Math.hypot(position[0] - anchor[0], position[1] - anchor[1])
  const ordered = [...districts].sort((a, b) => distance(a) - distance(b))
  const current = location ? districtById[location] : freeMovement && distance(ordered[0]) < 31 ? ordered[0] : undefined
  const inPlaza = !freeMovement || Math.hypot(playerX, playerZ) < 48
  const around = ordered.filter(district => district.id !== current?.id).slice(0, 2)

  return (
    <aside className="city-intel glass" aria-label="City intelligence" style={current ? districtTint(current) : undefined}>
      <div className="intel-heading"><ScanLine size={15} /><h2>City intelligence</h2><span className="intel-lines" aria-hidden="true" /></div>
      <div className="intel-location">
        <span className="intel-label"><MapPin size={12} /> Current location</span>
        <strong>{current?.landmark ?? (inPlaza ? 'Central Plaza' : 'Transit corridor')}</strong>
        <span>{current ? `SECTOR ${current.number} / ${current.name.toUpperCase()}` : inPlaza ? 'SECTOR 00 / CIVIC HUB' : 'CIVIC TRANSPORT NETWORK'}</span>
      </div>
      <div className="intel-progress">
        <div className="intel-progress-heading"><span className="intel-label">Exploration progress</span><strong>{explorationPercent(progress)}%</strong></div>
        <div className="intel-meter" role="progressbar" aria-label="Districts discovered" aria-valuenow={progress.visited.length} aria-valuemax={districts.length}>
          {districts.map(district => <i key={district.id} className={progress.visited.includes(district.id) ? 'filled' : ''} />)}
        </div>
        <p>{progress.visited.length} / {districts.length} districts discovered</p>
      </div>
      <div className="intel-nearby">
        <span className="intel-label">Nearby landmarks</span>
        {around.map(district => (
          <button key={district.id} onClick={() => openDistrict(district.id)} style={districtTint(district)}>
            <DistrictIcon id={district.id} size={14} /> {district.name}<ArrowUpRight size={12} />
          </button>
        ))}
      </div>
      <button className="intel-mission" onClick={() => setPanel('mission')}><Trophy size={14} /> View mission log <ArrowUpRight size={13} /></button>
    </aside>
  )
}

function CameraBar({ stage }: { stage: RefObject<HTMLElement | null> }) {
  const mode = useCity(state => state.mode)
  const setMode = useCity(state => state.setMode)
  const resetView = useCity(state => state.resetView)
  const weather = useCity(state => state.settings.weather)
  const changeSettings = useCity(state => state.changeSettings)
  const worldStatus = useCity(state => state.worldStatus)
  const [full, setFull] = useState(false)
  const [fullscreenMessage, setFullscreenMessage] = useState('')
  const WeatherIcon = weatherIcons[weather]
  const disabled = worldStatus === 'unavailable'

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === stage.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [stage])

  async function toggleFullscreen() {
    const element = stage.current
    if (!element?.requestFullscreen || document.fullscreenEnabled === false) {
      setFullscreenMessage('Fullscreen is unavailable in this browser.')
      return
    }
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await element.requestFullscreen()
      setFullscreenMessage('')
    } catch {
      setFullscreenMessage('Fullscreen could not be enabled.')
    }
  }

  return (
    <div className="camera-hud">
      {fullscreenMessage && <span role="status" className="hud-message">{fullscreenMessage}</span>}
      <div className="camera-bar glass" role="group" aria-label="City controls">
        <div className="camera-modes" role="group" aria-label="Exploration mode">
          {navigationModes.map(item => {
            const Icon = modeIcons[item]
            return (
              <button key={item} title={modeLabels[item]} aria-label={modeLabels[item]} aria-pressed={mode === item} disabled={disabled}
                onClick={() => { playCue(); setMode(item) }}>
                <Icon size={16} /><span>{modeLabels[item]}</span>
              </button>
            )
          })}
        </div>
        <span className="camera-divider" />
        <button className="camera-tool" onClick={() => { playCue(); resetView() }} title="Reset camera" aria-label="Reset camera" disabled={disabled}>
          <RotateCcw size={16} />
        </button>
        <label className="weather-select" title="Environmental mode" data-weather={weather}>
          <WeatherIcon size={16} />
          <span className="weather-label">{weatherLabels[weather]}</span>
          <ChevronDown size={12} />
          <select aria-label="Environmental mode" value={weather} onChange={event => { playCue(); changeSettings({ weather: event.target.value as Weather }) }}>
            {weatherModes.map(item => <option key={item} value={item}>{weatherLabels[item]}</option>)}
          </select>
        </label>
        <button className="camera-tool fullscreen-tool" onClick={() => void toggleFullscreen()} title={full ? 'Exit fullscreen' : 'Fullscreen'}
          aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}>
          {full ? <Minimize size={15} /> : <Maximize size={15} />}
        </button>
      </div>
    </div>
  )
}

const touchKeys = [
  { action: 'forward', name: 'Move forward', icon: ArrowUp },
  { action: 'left', name: 'Move left', icon: ArrowLeft },
  { action: 'back', name: 'Move back', icon: ArrowDown },
  { action: 'right', name: 'Move right', icon: ArrowRight },
  { action: 'up', name: 'Ascend', icon: ChevronDown },
  { action: 'down', name: 'Descend', icon: ChevronDown },
] as const

function TouchControls({ mode }: { mode: NavigationMode }) {
  if (mode === 'overview') return null

  function release(action: MoveAction) { setTouchMovement(action, false) }

  return (
    <div className={`touch-controls touch-controls--${mode}`} aria-label="Touch movement controls">
      {touchKeys.filter(key => mode === 'drone' || (key.action !== 'up' && key.action !== 'down')).map(({ action, name, icon: Icon }) => (
        <button key={action} data-action={action} aria-label={name}
          onPointerDown={event => {
            event.currentTarget.setPointerCapture(event.pointerId)
            setTouchMovement(action, true)
          }}
          onPointerUp={() => release(action)} onPointerCancel={() => release(action)} onLostPointerCapture={() => release(action)}
          onKeyDown={event => {
            if (event.key === ' ' || event.key === 'Enter') {
              event.preventDefault()
              setTouchMovement(action, true)
            }
          }}
          onKeyUp={() => release(action)} onBlur={() => release(action)}>
          <Icon size={18} />
        </button>
      ))}
    </div>
  )
}

const helpText = {
  overview: 'Drag to orbit · Scroll or pinch to zoom · Right-drag to pan',
  street: 'WASD or arrows to move · Drag to look · Shift to run · E to inspect',
  drone: 'WASD or arrows to fly · Drag to aim · Space / C to ascend / descend · Shift to boost',
}

export function CityHud({ stage }: { stage: RefObject<HTMLElement | null> }) {
  const phase = useCity(state => state.phase)
  const mode = useCity(state => state.mode)
  const nearby = useCity(state => state.pose.nearby)
  const openDistrict = useCity(state => state.openDistrict)
  const worldStatus = useCity(state => state.worldStatus)
  const [lockMessage, setLockMessage] = useState('')

  function lockMouse() {
    const canvas = stage.current?.querySelector('canvas')
    if (!canvas?.requestPointerLock) {
      setLockMessage('Drag the city view to look around.')
      return
    }
    setLockMessage('')
    try {
      const pending = canvas.requestPointerLock()
      void pending?.catch(() => setLockMessage('Mouse lock unavailable. Drag the city view to look around.'))
    } catch {
      setLockMessage('Mouse lock unavailable. Drag the city view to look around.')
    }
  }

  if (phase === 'cinematic') return null

  return (
    <div className="city-hud">
      <SystemReadout />
      <CityIntelligence />
      <Minimap />
      <CameraBar stage={stage} />
      {phase === 'explore' && (
        <>
          <div className="mode-guide glass">
            <Radio size={15} />
            <div><strong>{mode === 'street' ? 'Street explorer' : mode === 'drone' ? 'Drone view' : 'City overview'}</strong><span>{helpText[mode]}</span></div>
            {mode !== 'overview' && worldStatus === 'ready' && <button onClick={lockMouse} className="icon-button lock-mouse" aria-label="Lock mouse" title="Lock mouse"><Crosshair size={16} /></button>}
            {lockMessage && mode !== 'overview' && <span className="lock-message" role="status">{lockMessage}</span>}
          </div>
          {mode === 'street' && nearby && (
            <button className="interaction-prompt glass" onClick={() => openDistrict(nearby)}>
              <kbd>E</kbd> Inspect {districtById[nearby].name}
            </button>
          )}
          <TouchControls mode={mode} />
        </>
      )}
      {phase === 'welcome' && <div className="hero-coordinate" aria-hidden="true"><LocateFixed size={13} /> CENTRAL PLAZA <span>//</span> 00</div>}
    </div>
  )
}

export function DiscoveryNotice() {
  const notice = useCity(state => state.notice)
  const [dismissed, setDismissed] = useState(0)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setDismissed(notice.sequence), 4200)
    return () => clearTimeout(timer)
  }, [notice])

  return (
    <div className="notice-region" role="status" aria-live="polite">
      {notice && notice.sequence !== dismissed && (
        <div className="discovery-notice glass"><Trophy size={20} /><div><strong>{notice.title}</strong><span>{notice.detail}</span></div></div>
      )}
    </div>
  )
}
