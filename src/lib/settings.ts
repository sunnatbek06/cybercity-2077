import { clamp, qualityModes, weatherModes } from '../data/config'
import type { Graphics, Preset, Weather } from '../data/config'

export type Motion = 'system' | 'reduce'

export interface Settings {
  weather: Weather
  graphics: Graphics
  motion: Motion
  flashes: boolean
  showFps: boolean
  flightSpeed: number
  master: number
  ambient: number
  effects: number
}

export const defaultSettings: Settings = {
  weather: 'night', graphics: 'auto', motion: 'system', flashes: false, showFps: false,
  flightSpeed: 1, master: 0.65, ambient: 0.56, effects: 0.6,
}

const boundedNumber = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback

export function decodeSettings(value: unknown): Settings {
  if (!value || typeof value !== 'object') return defaultSettings
  const raw = value as Partial<Record<keyof Settings, unknown>>
  return {
    weather: weatherModes.find(mode => mode === raw.weather) ?? defaultSettings.weather,
    graphics: qualityModes.find(mode => mode === raw.graphics) ?? defaultSettings.graphics,
    motion: raw.motion === 'reduce' ? 'reduce' : 'system',
    flashes: raw.flashes === true,
    showFps: raw.showFps === true,
    flightSpeed: boundedNumber(raw.flightSpeed, defaultSettings.flightSpeed, 0.5, 2),
    master: boundedNumber(raw.master, defaultSettings.master, 0, 1),
    ambient: boundedNumber(raw.ambient, defaultSettings.ambient, 0, 1),
    effects: boundedNumber(raw.effects, defaultSettings.effects, 0, 1),
  }
}

export function recommendPreset(device = navigator, compact = matchMedia('(pointer: coarse) and (max-width: 1000px)').matches): Preset {
  const memory = (device as Navigator & { deviceMemory?: number }).deviceMemory
  if (compact || (memory !== undefined && memory <= 4) || (device.hardwareConcurrency || 4) <= 4) return 'low'
  return 'medium'
}

export function readStorage(key: string): unknown {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : undefined
  } catch {
    return undefined
  }
}
