export const roadCoordinates = [-195, -117, -39, 39, 117, 195] as const
export const blockCoordinates = [-156, -78, 0, 78, 156] as const
export const cityBoundary = 224
export const roadWidth = 13
export const simulationTime = '23:47'
export const navigationModes = ['overview', 'street', 'drone'] as const
export const weatherModes = ['night', 'rain', 'sunset'] as const
export const qualityModes = ['low', 'medium', 'ultra'] as const

export type NavigationMode = typeof navigationModes[number]
export type Weather = typeof weatherModes[number]
export type Preset = typeof qualityModes[number]
export type Graphics = 'auto' | Preset

export const modeLabels: Record<NavigationMode, string> = {
  overview: 'Overview', street: 'Street', drone: 'Drone',
}

export const weatherLabels: Record<Weather, string> = {
  night: 'Neon night', rain: 'Rainstorm', sunset: 'Sunset',
}

export const presets = {
  low: { dpr: 1, flightCount: 12, rain: 440, shadow: 0, bloom: 0, detail: 0 },
  medium: { dpr: 1.3, flightCount: 22, rain: 900, shadow: 512, bloom: 0.46, detail: 1 },
  ultra: { dpr: 1.75, flightCount: 36, rain: 1550, shadow: 1024, bloom: 0.72, detail: 2 },
} satisfies Record<Preset, {
  dpr: number; flightCount: number; rain: number; shadow: number; bloom: number; detail: number
}>

export const overviewPosition = [137, 128, 166] as const
export const overviewTarget = [0, 13, -9] as const
export const plazaPosition = [30, 29, 49] as const
export const plazaTarget = [0, 10, -2] as const
export const streetPosition = [7, 2.3, 30] as const
export const streetTarget = [1, 7, -20] as const
export const dronePosition = [42, 71, 136] as const

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
