import { districtIds } from '../data/districts'
import type { DistrictId } from '../data/districts'

export interface Progress {
  visited: DistrictId[]
  completed: DistrictId[]
  drone: boolean
}

export const emptyProgress: Progress = { visited: [], completed: [], drone: false }

export const achievements = [
  { id: 'first', name: 'First Contact', description: 'Discover your first district.', earned: (p: Progress) => p.visited.length >= 1 },
  { id: 'explorer', name: 'City Explorer', description: 'Discover four districts.', earned: (p: Progress) => p.visited.length >= 4 },
  { id: 'ai', name: 'AI Specialist', description: 'Complete the Nexus AI lab.', earned: (p: Progress) => p.completed.includes('nexus') },
  { id: 'green', name: 'Green Pioneer', description: 'Complete the Green Grid lab.', earned: (p: Progress) => p.completed.includes('green') },
  { id: 'drone', name: 'Sky Traveler', description: 'Enter drone mode.', earned: (p: Progress) => p.drone },
  { id: 'architect', name: 'Future Architect', description: 'Discover all eight districts.', earned: (p: Progress) => p.visited.length === districtIds.length },
  { id: 'master', name: 'Master of Tomorrow', description: 'Complete all eight labs.', earned: (p: Progress) => p.completed.length === districtIds.length },
]

export function decodeProgress(value: unknown): Progress {
  if (!value || typeof value !== 'object') return emptyProgress
  const raw = value as Partial<Record<keyof Progress, unknown>>
  const uniqueDistricts = (list: unknown) =>
    Array.isArray(list) ? districtIds.filter(id => list.includes(id)) : []
  const completed = uniqueDistricts(raw.completed)
  const discovered = uniqueDistricts(raw.visited)
  return {
    visited: districtIds.filter(id => discovered.includes(id) || completed.includes(id)),
    completed,
    drone: raw.drone === true,
  }
}

export function explorationPercent(progress: Progress) {
  return Math.round(100 * progress.visited.length / districtIds.length)
}

export function knowledgePoints(progress: Progress) {
  return progress.visited.length * 100 + progress.completed.length * 150
}
