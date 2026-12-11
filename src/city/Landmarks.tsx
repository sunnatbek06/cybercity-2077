import { useEffect, useState } from 'react'
import { Html, useCursor } from '@react-three/drei'
import { districtById, districts } from '../data/districts'
import type { DistrictId } from '../data/districts'
import { useCity } from '../lib/store'
import { DistrictIcon, districtTint } from '../components/identity'
import { CitySign, LandmarkDecor } from './LandmarkDecor'

export function Landmarks() {
  const [hovered, setHovered] = useState<DistrictId | null>(null)
  const phase = useCity(state => state.phase)
  const mode = useCity(state => state.mode)
  const selected = useCity(state => state.selected)
  const panel = useCity(state => state.panel)
  const open = useCity(state => state.openDistrict)
  const active = phase === 'explore' && !panel
  const focused = hovered && active ? districtById[hovered] : undefined
  useCursor(Boolean(focused))

  useEffect(() => {
    if (!active) setHovered(null)
  }, [active])

  return (
    <group name="Technology districts">
      {districts.map(district => (
        <group key={district.id} name={district.name} position={[district.position[0], 0, district.position[1]]}>
          <LandmarkDecor id={district.id} color={district.color} />
          <CitySign name={district.name} line={`Sector ${district.number} / ${district.category}`} color={district.color}
            position={[0, district.id === 'skyport' ? 6.4 : 7.8, 22.7]} />
          {active && (
            <mesh position={[0, district.markerHeight * .4, 0]}
              onPointerOver={event => { event.stopPropagation(); setHovered(district.id) }}
              onPointerOut={() => setHovered(previous => previous === district.id ? null : previous)}
              onClick={event => {
                if (event.delta < 5) {
                  event.stopPropagation()
                  open(district.id)
                }
              }}
              name={`${district.name} interaction area`}>
              <boxGeometry args={[39, district.markerHeight * .8, 39]} />
              <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
            </mesh>
          )}
          {focused?.id === district.id && (
            <mesh position={[0, .8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[26, 26.45, 48]} />
              <meshBasicMaterial color={district.color} transparent opacity={.85} depthWrite={false} />
            </mesh>
          )}
          {phase === 'explore' && mode !== 'street' && (
            <Html center position={[0, district.markerHeight + 4, 0]} zIndexRange={[3, 0]}
              pointerEvents={active ? 'auto' : 'none'}>
              {focused?.id === district.id ? (
                <div className="landmark-hint" style={districtTint(district)}>
                  <strong>{district.name}</strong><small>{district.category}</small><span>{district.summary}</span>
                </div>
              ) : (
                <button className="landmark-marker" style={districtTint(district)}
                  aria-label={`Landmark: ${district.name}`} aria-pressed={selected === district.id}
                  onClick={event => { event.stopPropagation(); open(district.id) }}>
                  <DistrictIcon id={district.id} size={13} /><span>{district.name}</span>
                </button>
              )}
            </Html>
          )}
        </group>
      ))}
    </group>
  )
}
