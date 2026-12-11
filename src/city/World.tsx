import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import { overviewPosition, presets } from '../data/config'
import { effectivePreset, useCity } from '../lib/store'
import { Architecture } from './Architecture'
import { CameraRig } from './CameraRig'
import { Environment } from './Environment'
import { Plaza } from './LandmarkDecor'
import { Landmarks } from './Landmarks'
import { Traffic } from './Traffic'

function RenderingHealth() {
  const canvas = useThree(state => state.gl.domElement)
  const frame = useRef(0)
  const sample = useRef({ elapsed: 0, frames: 0, consecutive: 0 })
  const setReady = useCity(state => state.setReady)
  const setUnavailable = useCity(state => state.setUnavailable)

  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault()
      setUnavailable()
    }
    canvas.addEventListener('webglcontextlost', lost)
    return () => {
      cancelAnimationFrame(frame.current)
      canvas.removeEventListener('webglcontextlost', lost)
    }
  }, [canvas, setUnavailable])

  useFrame((_, delta) => {
    const state = useCity.getState()
    if (!frame.current && state.worldStatus === 'loading') frame.current = requestAnimationFrame(setReady)
    if (state.phase === 'welcome' || document.hidden) return
    if (delta > .45) {
      sample.current.elapsed = 0
      sample.current.frames = 0
      sample.current.consecutive = 0
      return
    }
    const stats = sample.current
    stats.elapsed += delta
    stats.frames++
    if (stats.elapsed < 1.5) return
    const fps = Math.round(stats.frames / stats.elapsed)
    if (state.settings.showFps || state.fps !== null) state.setFps(state.settings.showFps ? fps : null)
    if (state.settings.graphics === 'auto') {
      stats.consecutive = fps < 32 ? stats.consecutive + 1 : 0
      if (stats.consecutive >= 3) {
        state.recommendLower()
        stats.consecutive = 0
      }
    } else stats.consecutive = 0
    stats.elapsed = 0
    stats.frames = 0
  })
  return null
}

export default function World() {
  const quality = useCity(effectivePreset)
  const phase = useCity(state => state.phase)
  const preset = presets[quality]

  return (
    <Canvas
      camera={{ position: [...overviewPosition], fov: 51, near: .19, far: 1800 }}
      frameloop={phase === 'welcome' ? 'demand' : 'always'}
      gl={{ alpha: false, antialias: true, powerPreference: 'high-performance' }}
      dpr={[.85, preset.dpr]}
      shadows={preset.shadow > 0 ? { type: THREE.PCFShadowMap } : false}
      fallback={<div role="status">3D could not start.</div>}
      onCreated={({ gl }) => {
        gl.domElement.setAttribute('aria-hidden', 'true')
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.18
      }}
    >
      <Environment quality={quality} />
      <Architecture quality={quality} />
      <Plaza />
      <Landmarks />
      <Traffic quality={quality} />
      <CameraRig />
      <RenderingHealth />
      {preset.bloom > 0 && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom intensity={preset.bloom} luminanceThreshold={.57} luminanceSmoothing={.22} mipmapBlur radius={.65} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
