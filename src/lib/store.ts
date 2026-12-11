import { create } from 'zustand'
import { districtById } from '../data/districts'
import type { DistrictId } from '../data/districts'
import type { NavigationMode, Preset } from '../data/config'
import { achievements, decodeProgress, emptyProgress } from './progress'
import type { Progress } from './progress'
import { decodeSettings, readStorage, recommendPreset } from './settings'
import type { Settings } from './settings'
import { roboforgeArm, roboforgePose } from '../simulations/models'
import type { ArmAngles } from '../simulations/models'

export type Panel = 'districts' | 'database' | 'mission' | 'about' | 'settings' | 'district'
export type Phase = 'welcome' | 'cinematic' | 'explore'
export type WorldStatus = 'loading' | 'ready' | 'unavailable'
export type AudioStatus = 'off' | 'on' | 'unavailable'

interface Pose {
  x: number
  z: number
  angle: number
  nearby: DistrictId | null
}

interface Notice {
  title: string
  detail: string
  sequence: number
}

interface CityState {
  phase: Phase
  worldStatus: WorldStatus
  bootSkipped: boolean
  panel: Panel | null
  mode: NavigationMode
  settings: Settings
  reduced: boolean
  recommendation: Preset
  progress: Progress
  roboforgeAngles: ArmAngles
  selected: DistrictId | null
  focus: { id: DistrictId; sequence: number } | null
  resetSequence: number
  pose: Pose
  fps: number | null
  audio: AudioStatus
  notice: Notice | null
  setReady: () => void
  setUnavailable: () => void
  setReduced: (reduced: boolean) => void
  skipBoot: () => void
  enter: () => void
  finishCinematic: () => void
  skipCinematic: () => void
  setPanel: (panel: Panel | null) => void
  setMode: (mode: NavigationMode) => void
  resetView: () => void
  openDistrict: (id: DistrictId, fly?: boolean) => void
  flyTo: (id: DistrictId) => void
  setPose: (pose: Pose) => void
  setFps: (fps: number | null) => void
  recommendLower: () => void
  changeSettings: (changes: Partial<Settings>) => void
  setAudio: (status: AudioStatus) => void
  adjustRoboforgeArm: (changes: Partial<ArmAngles>) => void
  complete: (id: DistrictId) => void
  resetProgress: () => void
}

const settingsKey = 'cybercity.settings.v1'
const progressKey = 'cybercity.progress.v1'
let sequence = 0

function note(progress: Progress, previous: Progress, title: string, detail: string): Notice {
  const unlocked = achievements.filter(item => item.earned(progress) && !item.earned(previous))
  return { title, detail: [detail, ...unlocked.map(item => item.name)].filter(Boolean).join(' · '), sequence: ++sequence }
}

function exitMouseLock() {
  if (typeof document !== 'undefined' && document.pointerLockElement) document.exitPointerLock?.()
}

const initialSettings = decodeSettings(readStorage(settingsKey))

export const useCity = create<CityState>((set, get) => ({
  phase: 'welcome',
  worldStatus: 'loading',
  bootSkipped: false,
  mode: 'overview',
  panel: null,
  settings: initialSettings,
  reduced: initialSettings.motion === 'reduce' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches),
  recommendation: typeof matchMedia === 'function' ? recommendPreset() : 'low',
  progress: decodeProgress(readStorage(progressKey)),
  roboforgeAngles: roboforgeArm.initialAngles,
  selected: null,
  focus: null,
  resetSequence: 0,
  pose: { x: 0, z: 0, angle: 0, nearby: null },
  fps: null,
  audio: 'off',
  notice: null,
  setReady: () => {
    if (get().worldStatus === 'loading') set({ worldStatus: 'ready' })
  },
  setUnavailable: () => {
    exitMouseLock()
    const state = get()
    set({
      worldStatus: 'unavailable', phase: 'welcome', bootSkipped: true, fps: null,
      panel: state.phase !== 'welcome' && !state.panel ? 'districts' : state.panel,
    })
  },
  setReduced: reduced => set({ reduced }),
  skipBoot: () => set({ bootSkipped: true }),
  enter: () => {
    const state = get()
    if (state.worldStatus === 'unavailable') {
      set({ panel: 'districts' })
      return
    }
    set({
      phase: state.reduced ? 'explore' : 'cinematic', bootSkipped: true, mode: 'overview',
      resetSequence: state.resetSequence + 1, focus: null, selected: null,
    })
  },
  finishCinematic: () => {
    if (get().phase === 'cinematic') set({ phase: 'explore' })
  },
  skipCinematic: () => {
    if (get().phase === 'cinematic') {
      set(state => ({ phase: 'explore', resetSequence: state.resetSequence + 1 }))
    }
  },
  setPanel: panel => {
    if (panel) exitMouseLock()
    set({ panel })
  },
  setMode: mode => {
    const state = get()
    if (state.phase === 'explore' && state.mode === mode) return
    exitMouseLock()
    if (state.worldStatus === 'unavailable') {
      set({ panel: 'districts' })
      return
    }
    const progress = mode === 'drone' && !state.progress.drone ? { ...state.progress, drone: true } : state.progress
    set({
      phase: 'explore', mode, focus: null, selected: null, bootSkipped: true,
      progress,
      notice: progress !== state.progress ? note(progress, state.progress, 'Drone mode online', 'Free flight engaged') : state.notice,
    })
  },
  resetView: () => {
    exitMouseLock()
    set(state => ({ focus: null, selected: null, resetSequence: state.resetSequence + 1 }))
  },
  flyTo: id => {
    exitMouseLock()
    if (get().worldStatus !== 'unavailable') {
      set({ selected: id, phase: 'explore', bootSkipped: true, mode: 'overview', focus: { id, sequence: ++sequence } })
    }
  },
  openDistrict: (id, fly = true) => {
    exitMouseLock()
    const state = get()
    const isNew = !state.progress.visited.includes(id)
    const progress = isNew ? { ...state.progress, visited: [...state.progress.visited, id] } : state.progress
    set({
      panel: 'district', selected: id, progress, bootSkipped: true,
      notice: isNew ? note(progress, state.progress, `${districtById[id].name} discovered`, '+100 knowledge points') : state.notice,
    })
    if (fly) get().flyTo(id)
  },
  setPose: pose => set({ pose }),
  setFps: fps => set({ fps }),
  recommendLower: () => {
    const current = get().recommendation
    if (current !== 'low') set({ recommendation: current === 'ultra' ? 'medium' : 'low' })
  },
  changeSettings: changes => set(state => ({ settings: { ...state.settings, ...changes } })),
  setAudio: audio => set({ audio }),
  adjustRoboforgeArm: changes => {
    set(state => ({ roboforgeAngles: { ...state.roboforgeAngles, ...changes } }))
    get().complete('roboforge')
  },
  complete: id => {
    const state = get()
    if (!state.progress.visited.includes(id) || state.progress.completed.includes(id)) return
    if (id === 'roboforge' && !roboforgePose(state.roboforgeAngles).reached) return
    const progress = { ...state.progress, completed: [...state.progress.completed, id] }
    set({
      progress,
      notice: note(progress, state.progress, `${districtById[id].name} data chip recovered`, '+150 knowledge points'),
    })
  },
  resetProgress: () => set({ progress: emptyProgress, roboforgeAngles: roboforgeArm.initialAngles, notice: null }),
}))

useCity.subscribe((state, previous) => {
  try {
    if (state.settings !== previous.settings) localStorage.setItem(settingsKey, JSON.stringify(state.settings))
    if (state.progress !== previous.progress) localStorage.setItem(progressKey, JSON.stringify(state.progress))
  } catch {
    // The session remains usable with storage disabled or full.
  }
})

export const effectivePreset = (state: CityState) =>
  state.settings.graphics === 'auto' ? state.recommendation : state.settings.graphics
