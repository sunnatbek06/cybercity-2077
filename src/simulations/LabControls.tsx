import { useId } from 'react'
import type { ReactNode } from 'react'

export type LabProps = { onChange: () => void }

export function Slider({ label, value, min, max, unit, step = 1, change }: {
  label: string; value: number; min: number; max: number; unit: string; step?: number; change: (value: number) => void
}) {
  const id = useId()
  return (
    <label className="setting-slider" htmlFor={id}>
      <span>{label}<output htmlFor={id}>{value}{unit}</output></span>
      <input id={id} aria-label={label} type="range" min={min} max={max} step={step} value={value}
        aria-valuetext={`${value}${unit}`} onChange={event => change(Number(event.target.value))} />
    </label>
  )
}

export function LabReadout({ label, children, id }: { label: string; children: ReactNode; id?: string }) {
  return <div className="lab-readout"><span>{label}</span><output aria-label={label} data-testid={id}>{children}</output></div>
}

export function LabNote({ children }: { children: ReactNode }) {
  return <p className="lab-note">{children}</p>
}
