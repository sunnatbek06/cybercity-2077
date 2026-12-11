import type { Weather } from '../data/config'
import { seededRandom } from '../data/config'
import { useCity } from './store'

let context: AudioContext | undefined
let master: GainNode | undefined
let ambience: GainNode | undefined
let soundEffects: GainNode | undefined
let rainMix: GainNode | undefined
let humMix: GainNode | undefined
let changeToken = 0
let enabling = false

function setWeather(weather: Weather) {
  if (!context || !rainMix || !humMix) return
  rainMix.gain.setTargetAtTime(weather === 'rain' ? 0.26 : 0, context.currentTime, 0.7)
  humMix.gain.setTargetAtTime(weather === 'rain' ? 0.022 : 0.055, context.currentTime, 0.7)
}

function applyAudioSettings() {
  if (!context) return
  const { settings, audio } = useCity.getState()
  master?.gain.setTargetAtTime(audio === 'on' ? settings.master : 0, context.currentTime, 0.12)
  ambience?.gain.setTargetAtTime(settings.ambient, context.currentTime, 0.1)
  soundEffects?.gain.setTargetAtTime(settings.effects, context.currentTime, 0.1)
  setWeather(settings.weather)
}

function initializeAudio() {
  const ctx = new AudioContext()
  context = ctx
  master = ctx.createGain()
  ambience = ctx.createGain()
  soundEffects = ctx.createGain()
  humMix = ctx.createGain()
  rainMix = ctx.createGain()
  master.gain.value = 0
  rainMix.gain.value = 0
  humMix.gain.value = 0
  master.connect(ctx.destination)
  ambience.connect(master)
  soundEffects.connect(master)
  humMix.connect(ambience)
  rainMix.connect(ambience)

  for (const frequency of [48, 72.1, 96.4]) {
    const voice = ctx.createOscillator()
    voice.type = 'sine'
    voice.frequency.value = frequency
    voice.connect(humMix)
    voice.start()
  }

  const random = seededRandom(2077)
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 2), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = (random() * 2 - 1) * 0.4
  const rain = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 660
  rain.buffer = buffer
  rain.loop = true
  rain.connect(filter).connect(rainMix)
  rain.start()
  return ctx
}

export async function toggleAudio() {
  const state = useCity.getState()
  const token = ++changeToken
  if (state.audio === 'on' || enabling) {
    enabling = false
    state.setAudio('off')
    return
  }
  enabling = true
  try {
    const ctx = context ?? initializeAudio()
    await ctx.resume()
    if (token !== changeToken) return
    if (ctx.state !== 'running') throw new Error('Audio is suspended')
    state.setAudio('on')
    playCue('click')
  } catch {
    if (token === changeToken) state.setAudio('unavailable')
  } finally {
    if (token === changeToken) enabling = false
  }
}

export function playCue(kind: 'click' | 'discovery' | 'thunder' = 'click') {
  if (!context || !soundEffects || context.state !== 'running' || useCity.getState().audio !== 'on') return
  const now = context.currentTime
  const voice = context.createOscillator()
  const gain = context.createGain()
  const duration = kind === 'thunder' ? 1.3 : kind === 'discovery' ? 0.37 : 0.085
  const frequency = kind === 'thunder' ? 47 : kind === 'discovery' ? 440 : 620
  voice.type = kind === 'thunder' ? 'triangle' : 'sine'
  voice.frequency.setValueAtTime(frequency, now)
  voice.frequency.exponentialRampToValueAtTime(frequency * (kind === 'discovery' ? 1.5 : 0.66), now + duration)
  gain.gain.setValueAtTime(0.001, now)
  gain.gain.exponentialRampToValueAtTime(kind === 'click' ? 0.075 : 0.13, now + 0.028)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  voice.connect(gain).connect(soundEffects)
  voice.onended = () => {
    voice.disconnect()
    gain.disconnect()
  }
  voice.start(now)
  voice.stop(now + duration)
}

useCity.subscribe((state, before) => {
  if (state.settings !== before.settings || state.audio !== before.audio) applyAudioSettings()
  if (state.notice && state.notice !== before.notice) playCue('discovery')
})

export function syncAudioVisibility() {
  if (document.hidden) void context?.suspend().catch(() => undefined)
  else if (useCity.getState().audio === 'on') {
    void context?.resume().catch(() => useCity.getState().setAudio('unavailable'))
  }
}
