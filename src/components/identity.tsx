import { Atom, Bot, Cpu, Leaf, Plane, Rocket, Scan, ShieldCheck, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { District, DistrictId } from '../data/districts'
import type { CSSProperties } from 'react'

const districtIcons: Record<DistrictId, LucideIcon> = {
  nexus: Cpu, quantum: Atom, roboforge: Bot, green: Leaf,
  neuralink: Scan, skyport: Plane, shield: ShieldCheck, orbital: Rocket,
}

export function DistrictIcon({ id, size = 18 }: { id: DistrictId; size?: number }) {
  const Icon = districtIcons[id]
  return <Icon size={size} aria-hidden="true" />
}

export function districtTint(district: District): CSSProperties {
  return { '--district': district.color } as CSSProperties
}

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark"><Zap size={19} strokeWidth={1.75} aria-hidden="true" /></span>
      <span className="brand-name">CYBERCITY <strong>2077</strong></span>
    </span>
  )
}
