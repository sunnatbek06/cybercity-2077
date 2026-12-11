import { useState } from 'react'
import { Check, FlaskConical, Microchip } from 'lucide-react'
import type { District, DistrictId } from '../data/districts'
import { useCity } from '../lib/store'
import { NeuralLab, QubitLab } from './ComputationLabs'
import { ArmLab, GridLab, TrafficLab } from './SystemsLabs'
import { OrbitLab, OverlayLab, SecurityLab } from './ExperienceLabs'
import type { ComponentType } from 'react'
import type { LabProps } from './LabControls'

const labs: Record<DistrictId, ComponentType<LabProps>> = {
  nexus: NeuralLab, quantum: QubitLab, roboforge: ArmLab, green: GridLab,
  neuralink: OverlayLab, skyport: TrafficLab, shield: SecurityLab, orbital: OrbitLab,
}

export function Lab({ district }: { district: District }) {
  const [changed, setChanged] = useState(false)
  const completed = useCity(state => state.progress.completed.includes(district.id))
  const complete = useCity(state => state.complete)
  const Demonstration = labs[district.id]

  return (
    <section className="district-lab" aria-label={district.lab}>
      <h3><FlaskConical size={18} />{district.lab}</h3>
      <Demonstration onChange={() => setChanged(true)} />
      {district.id !== 'roboforge' && (
        <div className="lab-complete">
          <button className="primary-button" disabled={!changed || completed} onClick={() => complete(district.id)}>
            {completed ? <Check size={16} /> : <Microchip size={16} />}
            {completed ? 'Data chip collected' : 'Complete lab & collect chip'}
          </button>
          {!changed && !completed && <small>Try a control to unlock the data chip.</small>}
        </div>
      )}
    </section>
  )
}
