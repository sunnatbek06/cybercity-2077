import { useState } from 'react'
import { LabNote, LabReadout, Slider } from './LabControls'
import type { LabProps } from './LabControls'
import { orbitAt, passwordFeedback } from './models'

export function OverlayLab({ onChange }: LabProps) {
  const [world, setWorld] = useState(false)
  const [camera, setCamera] = useState(0)
  const projected = 160 - camera * 1.12
  const overlay = world ? projected : 160

  return (
    <>
      <p>Pan the simulated camera and switch overlay types. The label can stay at a screen coordinate or follow the object.</p>
      <svg className="lab-graphic" viewBox="0 0 320 181" role="img" aria-label={`The marker is ${Math.round(Math.abs(overlay - projected))} pixels from its object`}>
        <path d="M0 150L160 91L320 150 M24 170L160 91L296 170 M77 178L160 91L243 178 M0 139H320 M0 159H320 M0 174H320"
          fill="none" opacity=".4" stroke="#7698b4" />
        <g transform={`translate(${projected - 26} 59)`}>
          <path d="M0 13L26 0L52 13V61L26 74L0 61Z M0 13L26 27L52 13 M26 27V74"
            fill="#142941" stroke="#81a5c7" />
        </g>
        <path d={`M${overlay} 44V58`} stroke="currentColor" strokeDasharray="3 2" />
        <rect x={overlay - 40} y="23" width="80" height="21" rx="4" fill="#241a36" stroke="currentColor" />
        <text x={overlay} y="37" textAnchor="middle">EXHIBIT</text>
      </svg>
      <div className="lab-actions" role="group" aria-label="Overlay type">
        <button className="secondary-button" aria-pressed={!world} onClick={() => { setWorld(false); onChange() }}>Screen overlay</button>
        <button className="secondary-button" aria-pressed={world} onClick={() => { setWorld(true); onChange() }}>World-anchored AR</button>
      </div>
      <Slider label="Camera pan" value={camera} min={-65} max={65} unit=" units" change={value => { setCamera(value); onChange() }} />
      <LabReadout label="Label offset from object" id="overlay-result">{Math.round(Math.abs(overlay - projected))} px</LabReadout>
      <LabNote>This simplified projection runs on the page. It uses no camera, headset or tracking data.</LabNote>
    </>
  )
}

export function SecurityLab({ onChange }: LabProps) {
  const [sample, setSample] = useState('')
  const [operator, setOperator] = useState(false)
  const feedback = passwordFeedback(sample)

  return (
    <>
      <p>Try a made-up password to see how length and obvious patterns can affect a simple local assessment.</p>
      <label className="field-label">
        Practice password
        <input type="password" placeholder="Enter a fictional sample" autoComplete="off" spellCheck={false}
          maxLength={128} value={sample} onChange={event => { setSample(event.target.value); if (event.target.value) onChange() }} />
      </label>
      <button className="text-button" onClick={() => { setSample('violet mango ferry violin'); onChange() }}>Try a sample passphrase</button>
      <div className="severity-bar" aria-hidden="true">{[1, 2, 3].map(level => <span key={level} className={level <= feedback.level ? 'severity-bar--filled' : ''} />)}</div>
      <LabReadout label="Strength feedback" id="security-result">{feedback.label}</LabReadout>
      <p>{feedback.hint}</p>
      <div className="lab-inspection">
        <h4>Check access to the city control room</h4>
        <div className="lab-actions" role="group" aria-label="Example account role">
          <button className="secondary-button" aria-pressed={!operator} onClick={() => { setOperator(false); onChange() }}>Guest</button>
          <button className="secondary-button" aria-pressed={operator} onClick={() => { setOperator(true); onChange() }}>Authorized operator</button>
        </div>
        <p>{operator ? 'Allowed. This role has permission to enter the control room.' : 'Denied. Guests may view public exhibits only.'}</p>
      </div>
      <LabNote>The text stays in memory while this exercise is open. The heuristic checks length and a few patterns and cannot certify a real password’s strength.</LabNote>
    </>
  )
}

export function OrbitLab({ onChange }: LabProps) {
  const [altitude, setAltitude] = useState(400)
  const orbit = orbitAt(altitude)
  const rx = 53 + Math.sqrt(altitude / 36000) * 75
  const ry = rx * .47
  const duration = 4 + 12 * (orbit.periodMinute - 88) / 1360

  return (
    <>
      <p>Raise the satellite to compare speed and orbital period at different distances from Earth.</p>
      <svg className="lab-graphic" viewBox="0 0 320 181" role="img" aria-label="A not-to-scale Earth with one circular orbital path drawn in perspective">
        <ellipse cx="160" cy="90" rx={rx} ry={ry} fill="none" stroke="currentColor" opacity=".55" strokeDasharray="5 4" />
        <circle cx="160" cy="90" r="35" fill="#223c62" stroke="#a8cfff" />
        <path d="M132 77l13-13 18 8 3 14-15 7-2 14-12-8 M171 91l14-7 9 11-7 13-17 7-7-10z" fill="#6cbaad" opacity=".75" />
        <path d={`M${160 - rx} 90 A${rx} ${ry} 0 1 0 ${160 + rx} 90`} fill="none" stroke="currentColor" opacity=".65" />
        <circle className="reduced-vehicle" cx={160 + rx} cy="90" r="5" fill="currentColor" />
        <circle className="moving-vehicle" r="5" fill="currentColor">
          <animateMotion key={altitude} dur={`${duration}s`} path={`M${160 + rx} 90 A${rx} ${ry} 0 1 1 ${160 - rx} 90 A${rx} ${ry} 0 1 1 ${160 + rx} 90`}
            repeatCount="indefinite" />
        </circle>
      </svg>
      <Slider label="Orbital altitude" value={altitude} min={200} max={36000} step={100} unit=" km" change={value => { setAltitude(value); onChange() }} />
      <div className="lab-readouts">
        <LabReadout label="Orbital period" id="orbit-result">{orbit.periodMinute.toFixed(1)} min</LabReadout>
        <LabReadout label="Circular orbital speed">{orbit.speed.toFixed(2)} km/s</LabReadout>
      </div>
      <LabNote>Two-body circular model using Earth’s mean radius. The orbit is compressed for display and animated on a shortened time scale. Drag and perturbations are excluded.</LabNote>
    </>
  )
}
