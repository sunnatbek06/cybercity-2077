import { useState } from 'react'
import { Check, Microchip } from 'lucide-react'
import { useCity } from '../lib/store'
import { LabNote, LabReadout, Slider } from './LabControls'
import type { LabProps } from './LabControls'
import { gridOutput, roboforgeArm, roboforgePose, trafficFlow } from './models'

export function ArmLab() {
  const angles = useCity(state => state.roboforgeAngles)
  const adjust = useCity(state => state.adjustRoboforgeArm)
  const collected = useCity(state => state.progress.completed.includes('roboforge'))
  const pose = roboforgePose(angles)
  const root = { x: 132, y: 147 }
  const toGraphic = ({ x, y }: { x: number; y: number }) => [root.x + x, root.y + y] as const
  const [jx, jy] = toGraphic(pose.joint)
  const [tx, ty] = toGraphic(pose.tip)
  const [targetX, targetY] = toGraphic(roboforgeArm.target)

  return (
    <>
      <p>Guide the gripper into the target. The rooftop arm follows both joint sliders.</p>
      <svg className="lab-graphic" viewBox="0 0 320 181" role="img" aria-label={pose.reached ? 'Gripper has reached the target' : 'Robot arm and target positions'}>
        <path d="M28 157H292 M28 165H292" stroke="#2b455e" />
        <circle cx={targetX} cy={targetY} r={roboforgeArm.radius} fill="none" stroke={pose.reached ? '#6afaaa' : '#90a5be'} strokeDasharray="4 3" />
        <rect x="103" y="145" width="58" height="12" rx="3" fill="#263f50" />
        <path d={`M${root.x} ${root.y}L${jx} ${jy}L${tx} ${ty}`} fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
        <circle cx={root.x} cy={root.y} r="10" fill="#17283b" stroke="currentColor" />
        <circle cx={jx} cy={jy} r="8" fill="#17283b" stroke="currentColor" />
        <circle cx={tx} cy={ty} r="5" fill="currentColor" />
      </svg>
      <div className="lab-inputs">
        <Slider label="Shoulder angle" value={angles.shoulder} min={15} max={165} unit="°" change={shoulder => adjust({ shoulder })} />
        <Slider label="Elbow angle" value={angles.elbow} min={-105} max={38} unit="°" change={elbow => adjust({ elbow })} />
      </div>
      <div className="lab-complete" role="status">
        {collected ? <Check size={16} color="#6afaaa" /> : <Microchip size={16} />}
        <small>{collected ? 'Data chip collected' : 'Reach the target to collect the data chip.'}</small>
      </div>
      <div className="lab-readouts">
        <LabReadout label="Gripper position" id="arm-result">{Math.round(pose.tip.x)}, {Math.round(-pose.tip.y)}</LabReadout>
        <LabReadout label="Target distance">{Math.round(pose.distance)} units</LabReadout>
      </div>
      <LabNote>Two rigid links move in a plane. The display uses arbitrary distance units and excludes gravity, payloads, joint torques and collisions.</LabNote>
    </>
  )
}

export function GridLab({ onChange }: LabProps) {
  const [sun, setSun] = useState(65)
  const [wind, setWind] = useState(8)
  const output = gridOutput(sun, wind)
  const power = [output.solar, output.turbine, output.total]
  const names = ['Solar', 'Wind', 'Total']

  return (
    <>
      <p>Change the sunlight and wind speed to meet the district’s 120 kW demand.</p>
      <svg className="lab-graphic" viewBox="0 0 320 181" role="img" aria-label="Bar chart of solar, wind and total power with a demand threshold">
        <path d="M26 145H292 M26 72H292" stroke="#6d8f9f" strokeDasharray="4 3" />
        <text x="289" y="65" textAnchor="end">120 kW demand</text>
        {power.map((value, index) => (
          <g key={names[index]}>
            <rect x={43 + 92 * index} y={145 - value * .61} width="49" height={Math.max(1, value * .61)}
              fill="currentColor" opacity={.37 + index * .23} rx="4" />
            <text x={67 + index * 92} y="167" textAnchor="middle">{names[index]}</text>
          </g>
        ))}
      </svg>
      <div className="lab-inputs">
        <Slider label="Sunlight" value={sun} min={0} max={100} unit="%" change={value => { setSun(value); onChange() }} />
        <Slider label="Wind speed" value={wind} min={0} max={29} unit=" m/s" change={value => { setWind(value); onChange() }} />
      </div>
      <div className="lab-readouts">
        <LabReadout label="Total generation" id="grid-result">{output.total.toFixed(1)} kW</LabReadout>
        <LabReadout label={output.balance >= 0 ? 'Available to store' : 'Grid supply needed'}>{Math.abs(output.balance).toFixed(1)} kW</LabReadout>
      </div>
      <LabNote>Solar output scales linearly. The toy wind turbine uses a cubic ramp, a rated cap and cut-in and cut-out speeds. Energy stored over time would be measured in kWh.</LabNote>
    </>
  )
}

const vehicleParts = [
  { name: 'Camera', details: 'Recognizes lane markings and traffic signs. Glare and poor visibility can reduce usable detail.' },
  { name: 'Radar', details: 'Estimates range and relative speed. Radar observations can complement image data.' },
  { name: 'Planner', details: 'Uses a model of nearby traffic to choose a legal, feasible path with safe separation.' },
]

export function TrafficLab({ onChange }: LabProps) {
  const [density, setDensity] = useState(35)
  const [part, setPart] = useState(0)
  const flow = trafficFlow(density)

  return (
    <>
      <p>Load a closed loop with more shuttles. Watch how speed changes as the space between vehicles shrinks.</p>
      <svg className="lab-graphic" viewBox="0 0 320 181" role="img" aria-label={`${flow.vehicles} vehicles circulating around a closed test track`}>
        <ellipse cx="160" cy="90" rx="113" ry="52" fill="none" stroke="#253d57" strokeWidth="18" />
        <ellipse cx="160" cy="90" rx="113" ry="52" fill="none" stroke="currentColor" opacity=".35" strokeDasharray="5 5" />
        {Array.from({ length: flow.vehicles }, (_, i) => {
          const offset = i / flow.vehicles
          const angle = offset * Math.PI * 2
          const duration = 160 / flow.speed
          return (
            <g key={i}>
              <circle className="reduced-vehicle" cx={160 + Math.cos(angle) * 113} cy={90 + Math.sin(angle) * 52} r="4" fill="currentColor" />
              <rect className="moving-vehicle" x="-5" y="-3" width="10" height="6" rx="2" fill="currentColor">
                <animateMotion dur={`${duration}s`} begin={`${-offset * duration}s`} repeatCount="indefinite"
                  rotate="auto" path="M273 90 A113 52 0 1 1 47 90 A113 52 0 1 1 273 90" />
              </rect>
            </g>
          )
        })}
        <text x="160" y="95" textAnchor="middle">{flow.vehicles} SHUTTLES</text>
      </svg>
      <Slider label="Traffic density" value={density} min={5} max={100} unit="%" change={value => { setDensity(value); onChange() }} />
      <div className="lab-readouts">
        <LabReadout label="Average speed" id="traffic-result">{flow.speed.toFixed(1)} km/h</LabReadout>
        <LabReadout label="Relative throughput">{flow.flow.toFixed(1)}</LabReadout>
      </div>
      <div className="lab-inspection">
        <h4>Inspect a shuttle</h4>
        <div className="lab-actions" role="group" aria-label="Vehicle component">
          {vehicleParts.map((item, index) => <button className="secondary-button" aria-pressed={part === index} key={item.name}
            onClick={() => { setPart(index); onChange() }}>{item.name}</button>)}
        </div>
        <p>{vehicleParts[part].details}</p>
      </div>
      <LabNote>A toy density–speed relationship uses evenly spaced vehicles on one lane. It illustrates congestion and excludes actual driving decisions.</LabNote>
    </>
  )
}
