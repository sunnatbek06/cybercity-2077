import { Volume2, VolumeX } from 'lucide-react'
import { qualityModes, weatherLabels, weatherModes } from '../data/config'
import type { Graphics, Weather } from '../data/config'
import { toggleAudio } from '../lib/audio'
import { effectivePreset, useCity } from '../lib/store'
import type { Motion } from '../lib/settings'
import { Slider } from '../simulations/LabControls'

export function SettingsPanel() {
  const settings = useCity(state => state.settings)
  const selected = useCity(effectivePreset)
  const recommendation = useCity(state => state.recommendation)
  const audio = useCity(state => state.audio)
  const change = useCity(state => state.changeSettings)

  return (
    <div className="settings-sections">
      <section>
        <h3>Environment & graphics</h3>
        <div className="settings-grid">
          <label className="field-label">Graphics preset
            <select value={settings.graphics} onChange={event => change({ graphics: event.target.value as Graphics })}>
              <option value="auto">Auto ({recommendation})</option>
              {qualityModes.map(quality => <option key={quality} value={quality}>{quality[0].toUpperCase() + quality.slice(1)}</option>)}
            </select>
          </label>
          <label className="field-label">Weather
            <select value={settings.weather} onChange={event => change({ weather: event.target.value as Weather })}>
              {weatherModes.map(weather => <option key={weather} value={weather}>{weatherLabels[weather]}</option>)}
            </select>
          </label>
        </div>
        <p className="setting-tip">Current quality is <strong>{selected}</strong>. Auto starts from device capabilities and can lower quality when frame time is consistently high.</p>
        <label className="check-label"><input type="checkbox" checked={settings.showFps} onChange={event => change({ showFps: event.target.checked })} /> Show frame rate</label>
        <label className="check-label"><input type="checkbox" checked={settings.flashes} onChange={event => change({ flashes: event.target.checked })} /> Enable distant lightning flashes</label>
        <Slider label="Drone flight speed" value={Math.round(settings.flightSpeed * 100)} min={50} max={200} step={25} unit="%" change={value => change({ flightSpeed: value / 100 })} />
      </section>
      <section>
        <h3>Motion</h3>
        <label className="field-label">Motion preference
          <select value={settings.motion} onChange={event => change({ motion: event.target.value as Motion })}>
            <option value="system">Follow device preference</option>
            <option value="reduce">Reduce motion</option>
          </select>
        </label>
        <p className="setting-tip">Reduced motion skips the flyover, limits ambient animation and disables lightning.</p>
      </section>
      <section>
        <div className="section-heading"><h3>Audio</h3>
          <button className="secondary-button" aria-pressed={audio === 'on'} onClick={() => void toggleAudio()}>
            {audio === 'on' ? <Volume2 size={16} /> : <VolumeX size={16} />}{audio === 'on' ? 'Mute sound' : 'Enable sound'}
          </button>
        </div>
        {audio === 'unavailable' && <p className="setting-tip" role="status">This browser did not start audio.</p>}
        <Slider label="Master volume" value={Math.round(settings.master * 100)} min={0} max={100} unit="%" change={value => change({ master: value / 100 })} />
        <Slider label="Ambient volume" value={Math.round(settings.ambient * 100)} min={0} max={100} unit="%" change={value => change({ ambient: value / 100 })} />
        <Slider label="Effects volume" value={Math.round(settings.effects * 100)} min={0} max={100} unit="%" change={value => change({ effects: value / 100 })} />
      </section>
    </div>
  )
}
