import { LocateFixed, Map, Minus, Plus } from 'lucide-react'
import { useId, useState } from 'react'
import { blockCoordinates, cityBoundary, clamp, roadCoordinates } from '../data/config'
import { districts } from '../data/districts'
import { useCity } from '../lib/store'
import { districtTint } from './identity'

const mapSize = 150
function coordinates(value: number) {
  // Keep the central district pins far enough apart to select independently.
  const distance = Math.abs(clamp(value, -cityBoundary, cityBoundary))
  const ring = 78
  const ringPixels = 42
  const outerPixels = mapSize / 2 - 3 - ringPixels
  const projected = distance <= ring
    ? distance / ring * ringPixels
    : ringPixels + (distance - ring) / (cityBoundary - ring) * outerPixels
  return mapSize / 2 + projected * Math.sign(value)
}

const footprint = (coordinate: number) => Math.abs(coordinate) > 78 ? 11 : 18
const mapPercent = (value: number) => `${coordinates(value) / mapSize * 100}%`

export function Minimap() {
  const pose = useCity(state => state.pose)
  const selected = useCity(state => state.selected)
  const openDistrict = useCity(state => state.openDistrict)
  const [collapsed, setCollapsed] = useState(false)
  const mapId = useId()

  return (
    <aside className={`minimap glass ${collapsed ? 'minimap--collapsed' : ''}`} aria-label="Interactive city minimap">
      <button className="minimap-heading" onClick={() => setCollapsed(value => !value)} aria-expanded={!collapsed} aria-controls={mapId}>
        <Map size={13} /><span>City map</span>{collapsed ? <Plus size={12} /> : <Minus size={12} />}
      </button>
      <div className="minimap-diagram" id={mapId} hidden={collapsed}>
        <svg viewBox="0 0 150 150" aria-hidden="true" className="map-roads">
          <rect x="3" y="3" width="144" height="144" rx="5" fill="#071321" stroke="#233f52" />
          {blockCoordinates.flatMap(x => blockCoordinates.map(z => (
            <rect key={`${x}/${z}`} x={coordinates(x) - footprint(x) / 2} y={coordinates(z) - footprint(z) / 2}
              width={footprint(x)} height={footprint(z)} rx="2"
              fill={x === 0 && z === 0 ? '#163548' : '#112636'} stroke="#1c3849" strokeWidth=".6" />
          )))}
          {roadCoordinates.map(value => (
            <path key={value} d={`M${coordinates(value)} 4V146 M4 ${coordinates(value)}H146`}
              stroke={Math.abs(value) === 39 ? '#305b70' : '#1b384a'} strokeWidth={Math.abs(value) === 39 ? 1.6 : 1} />
          ))}
          <circle cx="75" cy="75" r="8" fill="none" stroke="#37697d" />
        </svg>
        <span className="map-north" aria-hidden="true">N</span>
        {districts.map(district => (
          <button key={district.id} className="map-district" title={district.name}
            aria-label={`Map: ${district.name}`} aria-pressed={selected === district.id}
            style={{ ...districtTint(district), left: mapPercent(district.position[0]), top: mapPercent(district.position[1]) }}
            onClick={() => openDistrict(district.id)}><span /></button>
        ))}
        <span className="map-player" data-x={pose.x.toFixed(1)} data-z={pose.z.toFixed(1)} style={{ left: mapPercent(pose.x), top: mapPercent(pose.z), rotate: `${pose.angle}rad` }} aria-hidden="true" />
      </div>
      {!collapsed && <span className="minimap-key"><LocateFixed size={10} /> You <span>·</span><i /> District</span>}
    </aside>
  )
}
