import { useState } from 'react'
import { LabNote, LabReadout, Slider } from './LabControls'
import type { LabProps } from './LabControls'
import { neuralPrediction, qubitProbabilities } from './models'

const percent = (value: number) => `${Math.round(value * 100)}%`

export function NeuralLab({ onChange }: LabProps) {
  const [load, setLoad] = useState(40)
  const [temperature, setTemperature] = useState(45)
  const values = neuralPrediction(load, temperature)
  const layers = [
    { x: 43, nodes: [{ y: 57, value: load / 100, name: 'Load' }, { y: 124, value: temperature / 100, name: 'Heat' }] },
    { x: 160, nodes: [{ y: 57, value: values.heat, name: 'H₁' }, { y: 124, value: values.demand, name: 'H₂' }] },
    { x: 277, nodes: [{ y: 91, value: values.probability, name: 'Risk' }] },
  ]

  return (
    <>
      <p>Change demand and temperature to see how a small neural network estimates overload risk.</p>
      <svg className="lab-graphic" viewBox="0 0 320 181" role="img" aria-label="Two inputs feed two hidden nodes and one overload risk prediction">
        {layers.slice(0, -1).flatMap((layer, index) => layer.nodes.flatMap(node => (
          layers[index + 1].nodes.map(next => <line key={`${layer.x}-${node.y}-${next.y}`} x1={layer.x} x2={layers[index + 1].x}
            y1={node.y} y2={next.y} stroke="currentColor" strokeWidth={1 + node.value * 2} opacity={0.15 + node.value * 0.6} />)
        )))}
        {layers.flatMap(layer => layer.nodes.map(node => (
          <g key={node.name} transform={`translate(${layer.x} ${node.y})`}>
            <circle r="17" fill="#0a1628" stroke="currentColor" />
            <circle r={4 + node.value * 11} fill="currentColor" opacity={0.28 + node.value * 0.62} />
            <text y="31" textAnchor="middle">{node.name}</text>
          </g>
        )))}
        <text x="43" y="19" textAnchor="middle">INPUT</text><text x="160" y="19" textAnchor="middle">HIDDEN</text>
        <text x="277" y="19" textAnchor="middle">OUTPUT</text>
      </svg>
      <div className="lab-inputs">
        <Slider label="Electricity demand" value={load} min={0} max={100} unit="%" change={value => { setLoad(value); onChange() }} />
        <Slider label="Temperature index" value={temperature} min={0} max={100} unit="%" change={value => { setTemperature(value); onChange() }} />
      </div>
      <LabReadout label="Predicted overload risk" id="neural-result">{percent(values.probability)}</LabReadout>
      <LabNote>Fixed, hand-chosen weights and sigmoid activations. This model illustrates a calculation. Its output has no real-world calibration.</LabNote>
    </>
  )
}

export function QubitLab({ onChange }: LabProps) {
  const [theta, setTheta] = useState(60)
  const [phase, setPhase] = useState(0)
  const [basis, setBasis] = useState<'Z' | 'X'>('Z')
  const [sample, setSample] = useState('')
  const state = qubitProbabilities(theta, phase, basis)
  const polar = theta * Math.PI / 180
  const azimuth = phase * Math.PI / 180
  const x = 160 + 62 * Math.sin(polar) * Math.cos(azimuth)
  const y = 90 - 62 * Math.cos(polar) + 19 * Math.sin(polar) * Math.sin(azimuth)

  function update(change: () => void) {
    change()
    setSample('')
    onChange()
  }

  return (
    <>
      <p>Prepare a single qubit, choose a measurement basis and sample the resulting probabilities.</p>
      <svg className="lab-graphic" viewBox="0 0 320 181" role="img" aria-label="A projection of the qubit state on a Bloch sphere">
        <circle cx="160" cy="90" r="62" fill="#101a30" stroke="currentColor" opacity=".5" />
        <ellipse cx="160" cy="90" rx="62" ry="19" fill="none" stroke="currentColor" opacity=".4" />
        <ellipse cx="160" cy="90" rx="21" ry="62" fill="none" stroke="currentColor" opacity=".4" />
        <path d="M79 90H241 M160 17V163" stroke="currentColor" opacity=".45" strokeDasharray="4 3" />
        <path d={`M160 90L${x} ${y}`} stroke="currentColor" strokeWidth="3" />
        <circle cx={x} cy={y} r="5" fill="currentColor" />
        <text x="174" y="26">|0⟩</text><text x="174" y="157">|1⟩</text><text x="226" y="82">+X</text>
      </svg>
      <div className="lab-inputs">
        <Slider label="Polar angle θ" value={theta} min={0} max={180} unit="°" change={value => update(() => setTheta(value))} />
        <Slider label="Relative phase φ" value={phase} min={0} max={360} unit="°" change={value => update(() => setPhase(value))} />
      </div>
      <div className="lab-actions" role="group" aria-label="Measurement basis">
        {(['Z', 'X'] as const).map(item => <button className="secondary-button" key={item} aria-pressed={basis === item}
          onClick={() => update(() => setBasis(item))}>{item} basis</button>)}
        <button className="secondary-button" onClick={() => {
          setSample((Math.random() < state.zero ? (basis === 'X' ? '+' : '0') : (basis === 'X' ? '−' : '1')))
          onChange()
        }}>Measure qubit</button>
      </div>
      <div className="lab-readouts">
        <LabReadout label={basis === 'Z' ? 'Probability of 0' : 'Probability of +'} id="qubit-result">{percent(state.zero)}</LabReadout>
        <LabReadout label={basis === 'Z' ? 'Probability of 1' : 'Probability of −'}>{percent(state.one)}</LabReadout>
        <LabReadout label="Latest outcome">{sample || '—'}</LabReadout>
      </div>
      <LabNote>Each sample starts from the same prepared pure state. The Z basis is insensitive to phase, while the X basis can reveal it. This simulation excludes multi-qubit effects and noise.</LabNote>
    </>
  )
}
