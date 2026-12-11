import { useState } from 'react'
import { ArrowUpRight, Check, Lock, Microchip, Trophy } from 'lucide-react'
import { districts } from '../data/districts'
import { achievements, explorationPercent, knowledgePoints } from '../lib/progress'
import { useCity } from '../lib/store'
import { DistrictIcon, districtTint } from './identity'

export function MissionLog() {
  const progress = useCity(state => state.progress)
  const reset = useCity(state => state.resetProgress)
  const openDistrict = useCity(state => state.openDistrict)
  const [confirm, setConfirm] = useState(false)
  const [resetMessage, setResetMessage] = useState('')

  return (
    <div className="mission">
      <div className="mission-banner"><span className="mission-icon"><Trophy size={22} /></span><div><h3>Discover the Future</h3><p>Discover all eight districts and recover a data chip from each lab.</p></div></div>
      <div className="mission-metrics">
        <div><strong>{explorationPercent(progress)}%</strong><span>Exploration</span></div>
        <div><strong>{knowledgePoints(progress).toLocaleString('en-US')}</strong><span>Knowledge points</span></div>
        <div><strong>{progress.completed.length} / 8</strong><span>Data chips</span></div>
      </div>
      <h3 className="panel-section-label">District progress</h3>
      <div className="mission-grid">
        {districts.map(district => {
          const visited = progress.visited.includes(district.id)
          const collected = progress.completed.includes(district.id)
          return (
            <button key={district.id} style={districtTint(district)} onClick={() => openDistrict(district.id, false)}>
              <DistrictIcon id={district.id} /><span><strong>{district.name}</strong><small>{collected ? 'Chip collected' : visited ? 'Discovered' : 'Undiscovered'}</small></span>
              {collected ? <Microchip size={16} /> : <ArrowUpRight size={15} />}
            </button>
          )
        })}
      </div>
      <h3 className="panel-section-label">Achievements</h3>
      <ul className="achievement-list">
        {achievements.map(item => (
          <li key={item.id} className={item.earned(progress) ? 'achievement--earned' : ''}>
            {item.earned(progress) ? <Check size={16} aria-label="Earned" /> : <Lock size={15} aria-label="Locked" />}
            <span><strong>{item.name}</strong><small>{item.description}</small></span>
          </li>
        ))}
      </ul>
      {confirm ? (
        <div className="reset-confirm" role="group" aria-label="Confirm progress reset">
          <p>Clear discoveries, data chips and achievements on this device?</p>
          <button className="secondary-button danger-button" onClick={() => { reset(); setConfirm(false); setResetMessage('Exploration progress cleared.') }}>Clear progress</button>
          <button className="secondary-button" onClick={() => setConfirm(false)}>Cancel</button>
        </div>
      ) : <button className="text-button danger-button" onClick={() => { setConfirm(true); setResetMessage('') }}>Reset progress</button>}
      {resetMessage && <p role="status" className="setting-tip">{resetMessage}</p>}
    </div>
  )
}
