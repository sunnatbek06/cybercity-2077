import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Layers3 } from 'lucide-react'
import { asset, districts } from '../data/districts'
import type { District } from '../data/districts'
import { useCity } from '../lib/store'
import { DistrictIcon, districtTint } from './identity'

export function DistrictCard({ district, onClick }: { district: District; onClick: () => void }) {
  const visited = useCity(state => state.progress.visited.includes(district.id))
  return (
    <button className="district-card" style={districtTint(district)} onClick={onClick}
      aria-label={`Open ${district.name}, ${district.category}`}>
      <img src={asset(`${district.id}.webp`)} alt="" loading="lazy" decoding="async" width="442" height="442" />
      <span className="district-card-shade" />
      <span className="district-card-code">
        <DistrictIcon id={district.id} size={13} />
        <span>{district.number}</span>
        {visited && <span className="discovered-dot" aria-label="Discovered" />}
      </span>
      <ArrowUpRight className="district-card-arrow" size={15} aria-hidden="true" />
      <span className="district-card-text">
        <strong>{district.name}</strong>
        <small>{district.category}</small>
      </span>
    </button>
  )
}

export function DistrictDock() {
  const track = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(false)
  useEffect(() => {
    const list = track.current
    if (!list) return
    const check = () => setOverflow(list.scrollWidth > list.clientWidth + 2)
    const observer = new ResizeObserver(check)
    observer.observe(list)
    check()
    return () => observer.disconnect()
  }, [])
  const openDistrict = useCity(state => state.openDistrict)
  const reduced = useCity(state => state.reduced)
  const setPanel = useCity(state => state.setPanel)

  function scroll(direction: number) {
    const list = track.current
    if (!list) return
    const end = list.scrollWidth - list.clientWidth
    const target = direction > 0 && list.scrollLeft >= end - 2
      ? 0 : direction < 0 && list.scrollLeft <= 2
        ? end : list.scrollLeft + direction * list.clientWidth * 0.64
    list.scrollTo({ left: target, behavior: reduced ? 'instant' : 'smooth' })
  }

  return (
    <section className="district-dock" aria-labelledby="district-dock-title">
      <div className="dock-heading">
        <div className="dock-label">
          <div className="dock-icon"><Layers3 size={18} aria-hidden="true" /></div>
          <div><h2 id="district-dock-title">Technology Districts</h2><p>Choose a sector to investigate.</p></div>
        </div>
        <div className="dock-tools">
          <button className="text-button dock-directory" onClick={() => setPanel('districts')}>View all districts <ArrowUpRight size={13} /></button>
          <button hidden={!overflow} className="icon-button" aria-label="Scroll districts left" onClick={() => scroll(-1)}><ArrowLeft size={16} /></button>
          <button hidden={!overflow} className="icon-button" aria-label="Scroll districts right" onClick={() => scroll(1)}><ArrowRight size={16} /></button>
        </div>
      </div>
      <div className="district-track" ref={track}>
        {districts.map(district => <DistrictCard key={district.id} district={district} onClick={() => openDistrict(district.id)} />)}
      </div>
    </section>
  )
}
