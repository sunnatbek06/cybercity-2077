import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsInstance } from 'three-stdlib'
import gsap from 'gsap'
import * as THREE from 'three'
import {
  cityBoundary, clamp, dronePosition, overviewPosition, overviewTarget, plazaPosition, plazaTarget, streetPosition, streetTarget,
} from '../data/config'
import { districtById, districts } from '../data/districts'
import { touchMovement } from '../lib/movement'
import type { MoveAction } from '../lib/movement'
import { useCity } from '../lib/store'
import { districtNear, districtView, handoffView } from './cameraViews'
import { hitsObstacle, slideThroughCity } from './plan'

type Point = readonly [number, number, number]
const vector = (tuple: Point) => new THREE.Vector3(...tuple)

const motionKeys = new Map<string, MoveAction>([
  ['KeyW', 'forward'], ['ArrowUp', 'forward'], ['KeyS', 'back'], ['ArrowDown', 'back'],
  ['KeyA', 'left'], ['ArrowLeft', 'left'], ['KeyD', 'right'], ['ArrowRight', 'right'],
  ['Space', 'up'], ['KeyC', 'down'], ['ShiftLeft', 'boost'], ['ShiftRight', 'boost'],
])

const arrivalPath = new THREE.CatmullRomCurve3([
  [191, 162, 224], [123, 108, 175], [54, 71, 141], [39, 28, 116], [39, 10.5, 70], [32, 12, 47], plazaPosition,
].map(point => vector(point as Point)))
const arrivalSightline = new THREE.CatmullRomCurve3([
  [4, 18, -21], [0, 12, -17], [36, 22, -49], [30, 12, -33], [0, 11, -2], [0, 11, -4], plazaTarget,
].map(point => vector(point as Point)))

export function CameraRig() {
  const camera = useThree(state => state.camera)
  const canvas = useThree(state => state.gl.domElement)
  const invalidate = useThree(state => state.invalidate)
  const phase = useCity(state => state.phase)
  const mode = useCity(state => state.mode)
  const panel = useCity(state => state.panel)
  const focus = useCity(state => state.focus)
  const resetSequence = useCity(state => state.resetSequence)
  const reduced = useCity(state => state.reduced)
  const orbit = useRef<OrbitControlsInstance>(null)
  const transition = useRef(false)
  const heading = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))
  const destination = useRef(new THREE.Vector3())
  const forward = useRef(new THREE.Vector3())
  const right = useRef(new THREE.Vector3())
  const velocity = useRef(new THREE.Vector3())
  const safePosition = useRef(vector(overviewPosition))
  const keys = useRef(new Set<string>())
  const previousView = useRef({ phase, mode, resetSequence: -1 })
  const pendingFocus = useRef<THREE.Vector3 | null>(null)
  const draggingPointer = useRef<number | null>(null)
  const lastPointer = useRef({ x: 0, y: 0 })
  const nextReport = useRef(0)

  useEffect(() => {
    const controls = orbit.current
    if (!controls) return
    const previous = previousView.current
    const wasReset = previous.resetSequence !== resetSequence
    const modeChanged = previous.mode !== mode
    const orbitTarget = pendingFocus.current ?? controls.target
    previousView.current = { phase, mode, resetSequence }
    pendingFocus.current = null
    keys.current.clear()
    touchMovement.clear()
    velocity.current.set(0, 0, 0)
    draggingPointer.current = null
    nextReport.current = 0

    function aim(position: THREE.Vector3, target: THREE.Vector3) {
      if (!controls) return
      camera.position.copy(position)
      controls.target.copy(target)
      camera.lookAt(target)
      heading.current.setFromQuaternion(camera.quaternion, 'YXZ')
      safePosition.current.copy(position)
      invalidate()
    }

    function cinematic() {
      transition.current = true
      const tick = { t: 0 }
      aim(arrivalPath.getPoint(0), arrivalSightline.getPoint(0))
      return gsap.to(tick, {
        t: 1,
        duration: 7.4,
        ease: 'power1.inOut',
        onUpdate: () => aim(arrivalPath.getPoint(tick.t), arrivalSightline.getPoint(tick.t)),
        onComplete: () => {
          transition.current = false
          useCity.getState().finishCinematic()
        },
      })
    }

    let animation: gsap.core.Tween | undefined
    if (phase === 'cinematic') {
      if (reduced) useCity.getState().skipCinematic()
      else animation = cinematic()
    } else if (phase === 'welcome') {
      aim(vector(overviewPosition), vector(overviewTarget))
    } else if (focus) {
      const { position: goal, target } = districtView(districtById[focus.id])
      if (reduced || camera.position.distanceToSquared(goal) < .01) aim(goal, target)
      else {
        const current = camera.position.clone()
        const oldTarget = controls.target.clone()
        const overhead = current.clone().lerp(goal, .57)
        overhead.y = Math.max(current.y, goal.y, 95) + 7
        const flight = new THREE.CatmullRomCurve3([current, overhead, goal])
        const tick = { t: 0 }
        transition.current = true
        pendingFocus.current = target
        animation = gsap.to(tick, {
          t: 1, duration: 1.72, ease: 'power2.inOut',
          onUpdate: () => aim(flight.getPoint(tick.t), oldTarget.clone().lerp(target, tick.t)),
          onComplete: () => {
            pendingFocus.current = null
            transition.current = false
          },
        })
      }
    } else if (previous.phase === 'explore' && modeChanged && !wasReset) {
      const view = handoffView(mode, previous.mode, camera.position, camera.getWorldDirection(forward.current), orbitTarget)
      aim(view.position, view.target)
    } else if (wasReset || modeChanged || (previous.phase !== phase && previous.phase !== 'cinematic')) {
      if (mode === 'street') aim(vector(streetPosition), vector(streetTarget))
      else if (mode === 'drone') aim(vector(dronePosition), new THREE.Vector3(0, 32, 7))
      else aim(vector(overviewPosition), vector(overviewTarget))
    }

    return () => {
      animation?.kill()
      transition.current = false
    }
  }, [camera, focus, invalidate, mode, phase, reduced, resetSequence])

  useEffect(() => {
    const canMove = () => {
      const state = useCity.getState()
      return state.phase === 'explore' && state.mode !== 'overview' && !state.panel
    }
    const clear = () => {
      keys.current.clear()
      touchMovement.clear()
      draggingPointer.current = null
    }
    const down = (event: KeyboardEvent) => {
      if (!canMove() || event.ctrlKey || event.altKey || event.metaKey) return
      const focused = event.target
      if (focused instanceof HTMLElement && (focused.closest('input, select, textarea, [contenteditable]') || (event.code === 'Space' && focused.closest('button, a')))) return
      if (event.code === 'KeyE' && !event.repeat) {
        const state = useCity.getState()
        if (state.mode === 'street' && state.pose.nearby) state.openDistrict(state.pose.nearby)
      }
      if (motionKeys.has(event.code)) {
        if (event.code === 'Space' && useCity.getState().mode !== 'drone') return
        event.preventDefault()
        keys.current.add(event.code)
      }
    }
    const up = (event: KeyboardEvent) => { keys.current.delete(event.code) }
    const start = (event: PointerEvent) => {
      if (!canMove() || event.button !== 0 || document.pointerLockElement === canvas) return
      draggingPointer.current = event.pointerId
      lastPointer.current = { x: event.clientX, y: event.clientY }
      canvas.setPointerCapture(event.pointerId)
      canvas.style.cursor = 'grabbing'
    }
    const look = (event: PointerEvent) => {
      if (!canMove()) return
      const locked = document.pointerLockElement === canvas
      if (!locked && draggingPointer.current !== event.pointerId) return
      const dx = locked ? event.movementX : event.clientX - lastPointer.current.x
      const dy = locked ? event.movementY : event.clientY - lastPointer.current.y
      lastPointer.current = { x: event.clientX, y: event.clientY }
      heading.current.y -= dx * .0033
      heading.current.x = clamp(heading.current.x - dy * .0033, -1.44, 1.44)
      heading.current.z = 0
      camera.quaternion.setFromEuler(heading.current)
    }
    const end = (event: PointerEvent) => {
      if (draggingPointer.current === event.pointerId) {
        draggingPointer.current = null
        canvas.style.cursor = ''
      }
    }

    document.addEventListener('keydown', down)
    document.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    document.addEventListener('visibilitychange', clear)
    canvas.addEventListener('pointerdown', start)
    canvas.addEventListener('pointerup', end)
    canvas.addEventListener('lostpointercapture', end)
    canvas.addEventListener('pointercancel', end)
    document.addEventListener('pointermove', look)
    return () => {
      document.removeEventListener('keydown', down)
      document.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      document.removeEventListener('visibilitychange', clear)
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointerup', end)
      canvas.removeEventListener('lostpointercapture', end)
      canvas.removeEventListener('pointercancel', end)
      document.removeEventListener('pointermove', look)
      clear()
    }
  }, [camera, canvas])

  useFrame(({ clock }, delta) => {
    if (phase !== 'explore' || transition.current) return
    const dt = Math.min(delta, .042)
    const state = useCity.getState()
    const controls = orbit.current

    if (mode === 'overview' && controls && !state.panel) {
      controls.target.x = clamp(controls.target.x, -cityBoundary, cityBoundary)
      controls.target.z = clamp(controls.target.z, -cityBoundary, cityBoundary)
      controls.target.y = clamp(controls.target.y, 5, 92)
      camera.position.y = Math.max(camera.position.y, 8)
      if (hitsObstacle(camera.position.x, camera.position.y, camera.position.z, 2.3)) {
        camera.position.copy(safePosition.current)
      } else safePosition.current.copy(camera.position)
      camera.lookAt(controls.target)
    } else if (mode !== 'overview') {
      if (state.panel) {
        keys.current.clear()
        touchMovement.clear()
        velocity.current.set(0, 0, 0)
        return
      }
      const actionDown = (action: MoveAction) =>
        touchMovement.has(action) || [...keys.current].some(code => motionKeys.get(code) === action)
      const flying = mode === 'drone'
      const ahead = Number(actionDown('forward')) - Number(actionDown('back'))
      const across = Number(actionDown('right')) - Number(actionDown('left'))
      const vertical = flying ? Number(actionDown('up')) - Number(actionDown('down')) : 0
      const multiplier = actionDown('boost') ? 1.9 : 1
      const speed = multiplier * (flying ? 22 * state.settings.flightSpeed : 8.9)
      camera.getWorldDirection(forward.current)
      if (!flying) forward.current.y = 0
      forward.current.normalize()
      right.current.set(-forward.current.z, 0, forward.current.x).normalize()
      destination.current.copy(forward.current).multiplyScalar(ahead).addScaledVector(right.current, across)
      destination.current.y += vertical
      if (destination.current.lengthSq() > 1) destination.current.normalize()
      destination.current.multiplyScalar(speed)
      velocity.current.lerp(destination.current, 1 - Math.exp(-dt * 10))
      if (velocity.current.lengthSq() > .0002) {
        const position = camera.position
        const v = velocity.current
        position.set(...slideThroughCity([position.x, position.y, position.z], [v.x * dt, v.y * dt, v.z * dt], flying))
      }
    }

    if (clock.elapsedTime < nextReport.current) return
    nextReport.current = clock.elapsedTime + .13
    const direction = camera.getWorldDirection(forward.current)
    const { x, z } = camera.position
    const nearby = mode === 'street'
      ? districts.find(district => Math.hypot(x - district.entrance[0], z - district.entrance[1]) < 11)
      : districtNear(mode === 'overview' && controls ? controls.target : camera.position)
    state.setPose({ x, z, angle: Math.atan2(direction.x, -direction.z), nearby: nearby?.id ?? null })
  })

  return (
    <OrbitControls ref={orbit} enabled={mode === 'overview' && phase === 'explore' && !panel}
      makeDefault enableDamping dampingFactor={.1} rotateSpeed={.56} panSpeed={.77}
      minDistance={28} maxDistance={412} minPolarAngle={.14} maxPolarAngle={1.36} />
  )
}
