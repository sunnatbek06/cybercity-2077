import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Compass, FlaskConical, MapPin, X } from 'lucide-react'
import { asset, districtById, districts } from '../data/districts'
import type { District } from '../data/districts'
import { playCue } from '../lib/audio'
import { useCity } from '../lib/store'
import { Lab } from '../simulations/Lab'
import { DistrictCard } from './DistrictDock'
import { DistrictIcon, districtTint } from './identity'
import { Article, KnowledgeBase } from './Knowledge'
import { MissionLog } from './Mission'
import { SettingsPanel } from './Settings'

const panelTitles = {
  districts: 'City Directory',
  database: 'Technology Database',
  mission: 'Mission Log',
  about: 'About Cybercity 2077',
  settings: 'Settings',
}

function Directory() {
  const select = useCity(state => state.openDistrict)
  return (
    <>
      <p className="panel-lede">Eight districts, eight hands-on labs. Select a district to read its field guide or open a lab.</p>
      <div className="directory-grid">
        {districts.map(district => <DistrictCard district={district} key={district.id} onClick={() => select(district.id, false)} />)}
      </div>
    </>
  )
}

function About() {
  const open = useCity(state => state.setPanel)
  return (
    <div className="article-copy">
      <section><h3>A future city built to be explored</h3><p>Cybercity 2077 is an original fictional metropolis and an interactive exhibition about eight real fields of technology. The city network, local time and 2077 infrastructure are part of the simulation.</p></section>
      <section><h3>Getting around</h3><p>In Overview, drag to orbit, scroll or pinch to zoom, and right-drag to pan. In Street, use WASD or the arrow keys to move, drag or lock the mouse to look, and press E at an entrance. In Drone, use Space to ascend, C to descend and Shift to boost. Press Escape to release mouse lock.</p></section>
      <section><h3>Explore at your own pace</h3><p>Every article and lab is available from the city directory. The city uses local progress and settings, and has options for reduced motion, sound and graphics. The educational models explain their assumptions alongside their controls.</p></section>
      <button className="secondary-button" onClick={() => open('districts')}>Open city directory <ArrowRight size={16} /></button>
    </div>
  )
}

function DistrictPanel({ district }: { district: District }) {
  const [tab, setTab] = useState<'overview' | 'lab'>('overview')
  const openDistrict = useCity(state => state.openDistrict)
  const flyTo = useCity(state => state.flyTo)
  const setPanel = useCity(state => state.setPanel)
  const fallback = useCity(state => state.worldStatus === 'unavailable')
  const phase = useCity(state => state.phase)
  const selectedForView = useCity(state => state.focus?.id === district.id)
  const rooftopLab = district.id === 'roboforge' && tab === 'lab'
  const index = districts.indexOf(district)

  function showLandmark() {
    flyTo(district.id)
    if (rooftopLab && matchMedia('(max-width: 790px)').matches) setPanel(null)
  }

  return (
    <>
      <div className={`district-overview-image ${tab === 'lab' ? 'district-overview-image--lab' : ''}`}>
        <img src={asset(`${district.id}.webp`)} alt="" decoding="async" />
        <span><MapPin size={15} />{district.landmark}</span>
      </div>
      <div className="district-summary"><p>{district.summary}</p>
        {!fallback && (rooftopLab || phase === 'welcome' || !selectedForView) && (
          <button className="text-button" onClick={showLandmark}>
            <Compass size={15} />{rooftopLab ? 'View rooftop arm' : 'Fly to landmark'}
          </button>
        )}
      </div>
      <div className="district-tabs" role="group" aria-label="District content">
        <button aria-pressed={tab === 'overview'} onClick={() => setTab('overview')}>Overview</button>
        <button aria-pressed={tab === 'lab'} onClick={() => setTab('lab')}><FlaskConical size={15} /> Interactive lab</button>
      </div>
      {tab === 'overview'
        ? <Article district={district} onRelated={id => openDistrict(id, phase === 'explore')} />
        : <Lab district={district} />}
      <div className="district-nav">
        <button className="secondary-button" onClick={() => openDistrict(districts[(index + 7) % 8].id, phase === 'explore')}><ArrowLeft size={15} /> Previous district</button>
        <button className="secondary-button" onClick={() => openDistrict(districts[(index + 1) % 8].id, phase === 'explore')}>Next district <ArrowRight size={15} /></button>
      </div>
    </>
  )
}

export function Panels() {
  const panel = useCity(state => state.panel)
  const selected = useCity(state => state.selected)
  const setPanel = useCity(state => state.setPanel)
  const ref = useRef<HTMLDialogElement>(null)
  const scrollArea = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const district = panel === 'district' && selected ? districtById[selected] : undefined
  const title = district?.name ?? (panel && panel !== 'district' ? panelTitles[panel] : '')
  const isOpen = Boolean(panel)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (isOpen && !dialog.open) {
      trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.showModal()
    }
    if (!isOpen && dialog.open) {
      dialog.close()
      if (trigger.current?.isConnected) trigger.current.focus({ preventScroll: true })
      else document.querySelector<HTMLElement>('.brand-link')?.focus({ preventScroll: true })
    }
  }, [isOpen])

  useEffect(() => {
    if (title) {
      titleRef.current?.focus({ preventScroll: true })
      scrollArea.current?.scrollTo(0, 0)
    }
  }, [title])

  function close() {
    playCue()
    setPanel(null)
  }

  return (
    <dialog
      ref={ref}
      className={`city-panel ${district ? 'city-panel--drawer' : ''}`}
      aria-labelledby="panel-title"
      style={district ? districtTint(district) : undefined}
      onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      {panel && <div className="panel-surface">
        <header className="panel-header">
          <div>
            {district && <p className="panel-eyebrow"><DistrictIcon id={district.id} size={15} /> SECTOR {district.number} <span> / </span> {district.category}</p>}
            <h2 ref={titleRef} tabIndex={-1} id="panel-title">{title}</h2>
          </div>
          <button className="icon-button" aria-label="Close panel" title="Close panel" onClick={close}><X size={20} /></button>
        </header>
        <div className="panel-scroll" ref={scrollArea}>
          {district && <DistrictPanel district={district} key={district.id} />}
          {panel === 'database' && <KnowledgeBase />}
          {panel === 'districts' && <Directory />}
          {panel === 'settings' && <SettingsPanel />}
          {panel === 'mission' && <MissionLog />}
          {panel === 'about' && <About />}
        </div>
      </div>}
    </dialog>
  )
}
