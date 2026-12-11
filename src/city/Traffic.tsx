import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { presets, seededRandom } from '../data/config'
import type { Preset } from '../data/config'
import { useCity } from '../lib/store'

type RoutePoint = [number, number, number]
const route = (points: RoutePoint[]) => new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), true, 'centripetal')

const flightPaths = [
  route([[-134, 50, -128], [-37, 48, -103], [40, 48, -61], [116, 53, -18], [122, 54, 117], [41, 47, 97], [-38, 50, 112], [-121, 53, 53]]),
  route([[120, 101, -135], [134, 104, 0], [128, 102, 138], [-2, 109, 154], [-132, 109, 145], [-157, 97, 0], [-143, 104, -141], [0, 98, -161]]),
  route([[-205, 36, 207], [-115, 37, 124], [-38, 38, 40], [-44, 35, -42], [-38, 39, -116], [-196, 42, -158], [-226, 39, 40]]),
  route([[186, 72, 193], [49, 69, 120], [46, 75, 41], [41, 77, -53], [40, 70, -110], [157, 84, -160], [213, 75, 11]]),
]

const groundPaths = [
  route([[-37, .52, -38], [35, .52, -38], [37, .52, -34], [37, .52, 35], [32, .52, 37], [-34, .52, 37], [-37, .52, 33], [-37, .52, -33]]),
  route([[-116, .52, -118], [113, .52, -118], [118, .52, -113], [118, .52, 113], [113, .52, 118], [-113, .52, 118], [-118, .52, 113], [-118, .52, -113]]),
  route([[-116, .52, 193], [35, .52, 193], [38, .52, 189], [38, .52, 119], [33, .52, 116], [-113, .52, 116], [-116, .52, 120], [-116, .52, 189]]),
  route([[-120, 10.92, -177], [-120, 10.92, -93], [-120, 10.92, 55], [-120, 10.92, 182], [-121.5, 10.92, 188], [-122.55, 10.92, 167], [-122.55, 10.92, -167], [-121.5, 10.92, -187]]),
]

interface Vehicle {
  route: THREE.CatmullRomCurve3
  phase: number
  speed: number
  kind: number
}

function makeVehicles(count: number, flying: boolean): Vehicle[] {
  const random = seededRandom(flying ? 7077 : 1077)
  const paths = flying ? flightPaths : groundPaths
  const lanes = new Array(paths.length).fill(0)
  for (let index = 0; index < count; index++) lanes[index % paths.length]++
  return Array.from({ length: count }, (_, index) => {
    const lane = index % paths.length
    return {
      route: paths[lane],
      phase: (Math.floor(index / paths.length) / lanes[lane] + (random() - .5) * .018 + .032 * lane) % 1,
      speed: (flying ? 17 + lane * 4 : 9.8 + lane * 1.8) / paths[lane].getLength(),
      kind: flying ? (lane + Math.floor(index / paths.length)) % 4 : lane === 3 ? 2 : lane % 2,
    }
  })
}

const box = new THREE.BoxGeometry()
const shell = new THREE.CylinderGeometry(.54, .64, 1, 6)
shell.rotateX(Math.PI / 2)
const vehicleColors = ['#a8b7d1', '#6eaeca', '#a58dba', '#b88a8a']
const vehicleLights = ['#54deff', '#7affbd', '#a59cff', '#ff759d']
const shapes = [
  new THREE.Vector3(1.64, .62, 2.98),
  new THREE.Vector3(1.27, .68, 1.78),
  new THREE.Vector3(2.0, .88, 4.18),
  new THREE.Vector3(1.08, .51, 2.32),
]

function TrafficFleet({ count, flying }: { count: number; flying: boolean }) {
  const body = useRef<THREE.InstancedMesh>(null)
  const cabin = useRef<THREE.InstancedMesh>(null)
  const engines = useRef<THREE.InstancedMesh>(null)
  const tail = useRef<THREE.InstancedMesh>(null)
  const traffic = useMemo(() => makeVehicles(count, flying), [count, flying])
  const transforms = useMemo(() => ({
    parent: new THREE.Object3D(),
    piece: new THREE.Object3D(),
    tangent: new THREE.Vector3(),
    next: new THREE.Vector3(),
    color: new THREE.Color(),
  }), [])
  const time = useRef(0)
  const colorReady = useRef<THREE.InstancedMesh | null>(null)

  useFrame((_, delta) => {
    const [chassis, cockpit, drive, back] = [body.current, cabin.current, engines.current, tail.current]
    if (!chassis || !cockpit || !drive || !back) return
    const changed = colorReady.current !== chassis
    const { reduced } = useCity.getState()
    if (reduced && !changed) return
    if (!reduced) time.current += Math.min(delta, .045)
    const { parent, piece, tangent, next, color } = transforms
    const updated = [chassis, cockpit, drive, back]

    function place(mesh: THREE.InstancedMesh, index: number, x: number, y: number, z: number, w: number, h: number, d: number) {
      piece.position.set(x, y, z)
      piece.scale.set(w, h, d)
      piece.updateMatrix()
      piece.matrix.premultiply(parent.matrix)
      mesh.setMatrixAt(index, piece.matrix)
    }

    for (const [index, vehicle] of traffic.entries()) {
      const progress = (time.current * vehicle.speed + vehicle.phase + 1) % 1
      vehicle.route.getPointAt(progress, parent.position)
      vehicle.route.getTangentAt(progress, tangent)
      const yaw = Math.atan2(tangent.x, tangent.z)
      let roll = 0
      if (flying) {
        vehicle.route.getTangentAt((progress + .01) % 1, next)
        roll = THREE.MathUtils.clamp((tangent.x * next.z - tangent.z * next.x) * 1.35, -.34, .34)
        parent.position.y += Math.sin(progress * Math.PI * 4 + index) * .26
      }
      parent.rotation.set(-tangent.y * .65, yaw, roll, 'YXZ')
      parent.updateMatrix()
      const size = shapes[vehicle.kind]
      place(chassis, index, 0, 0, 0, size.x, size.y, size.z)
      place(cockpit, index, 0, size.y * .49, .17, size.x * .54, size.y * .43, size.z * .44)
      place(back, index, 0, -.05, -size.z * .41, size.x * .72, .16, .13)
      for (const side of [-1, 1]) {
        const engineIndex = index * 2 + (side === 1 ? 1 : 0)
        place(drive, engineIndex, size.x * .55 * side, flying ? -.1 : -.14, size.z * (flying ? -.19 : .43),
          flying ? .29 : .34, .17, flying ? size.z * .48 : .16)
        if (changed) drive.setColorAt(engineIndex, color.set(vehicleLights[vehicle.kind]).multiplyScalar(2.05))
      }
      if (changed) {
        chassis.setColorAt(index, color.set(vehicleColors[vehicle.kind]))
        back.setColorAt(index, color.set(flying ? '#ff7695' : '#ff6679').multiplyScalar(1.41))
      }
    }
    for (const mesh of updated) {
      mesh.instanceMatrix.needsUpdate = true
      if (changed && mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    colorReady.current = chassis
  })

  return (
    <group name={flying ? 'Flying taxis, shuttles, and drones' : 'Ground cars and automated transit'}>
      <instancedMesh ref={body} args={[shell, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial color="#ffffff" metalness={.58} roughness={.3} />
      </instancedMesh>
      <instancedMesh ref={cabin} args={[shell, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial color="#173450" emissive="#317592" emissiveIntensity={.39} metalness={.64} roughness={.25} />
      </instancedMesh>
      <instancedMesh ref={engines} args={[box, undefined, count * 2]} frustumCulled={false}>
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
      <instancedMesh ref={tail} args={[box, undefined, count]} frustumCulled={false}>
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
    </group>
  )
}

function RoboticWalkers({ count }: { count: number }) {
  const body = useRef<THREE.InstancedMesh>(null)
  const heads = useRef<THREE.InstancedMesh>(null)
  const legs = useRef<THREE.InstancedMesh>(null)
  const eyes = useRef<THREE.InstancedMesh>(null)
  const transforms = useMemo(() => ({ parent: new THREE.Object3D(), part: new THREE.Object3D() }), [])
  const time = useRef(0)

  useFrame((_, delta) => {
    const [torso, face, feet, leds] = [body.current, heads.current, legs.current, eyes.current]
    if (!torso || !face || !feet || !leds) return
    if (!useCity.getState().reduced) time.current += Math.min(delta, .05)
    const { parent, part } = transforms
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2 + time.current * (i % 2 === 0 ? .068 : -.054)
      const radius = i % 2 === 0 ? 24.7 : 16.8
      const sway = useCity.getState().reduced ? 0 : Math.sin(time.current * 6.9 + i * 1.38)
      parent.position.set(Math.cos(angle) * radius, radius > 20 ? .47 : .84, Math.sin(angle) * radius)
      parent.rotation.y = -angle + (i % 2 === 0 ? 0 : Math.PI)
      parent.updateMatrix()

      function personPart(mesh: THREE.InstancedMesh, index: number, x: number, y: number, z: number, w: number, h: number, d: number, pitch = 0) {
        part.position.set(x, y, z)
        part.scale.set(w, h, d)
        part.rotation.x = pitch
        part.updateMatrix()
        mesh.setMatrixAt(index, part.matrix.premultiply(parent.matrix))
      }
      personPart(torso, i, 0, 1.27, 0, .48, .72, .35)
      personPart(face, i, 0, 1.79, .04, .35, .31, .35)
      personPart(leds, i, 0, 1.83, .228, .24, .045, .045)
      personPart(feet, i * 2, -.125, .52, .14 * sway, .148, .84, .165, sway * .33)
      personPart(feet, i * 2 + 1, .125, .52, -.14 * sway, .148, .84, .165, -sway * .33)
    }
    for (const mesh of [torso, face, feet, leds]) mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <group name="Robotic plaza pedestrians">
      <instancedMesh ref={body} args={[box, undefined, count]} frustumCulled={false}><meshStandardMaterial color="#839eb8" metalness={.49} /></instancedMesh>
      <instancedMesh ref={heads} args={[box, undefined, count]} frustumCulled={false}><meshStandardMaterial color="#3c5877" metalness={.54} /></instancedMesh>
      <instancedMesh ref={legs} args={[box, undefined, count * 2]} frustumCulled={false}><meshStandardMaterial color="#536680" metalness={.54} /></instancedMesh>
      <instancedMesh ref={eyes} args={[box, undefined, count]} frustumCulled={false}><meshBasicMaterial color="#5feeff" /></instancedMesh>
    </group>
  )
}

export function Traffic({ quality }: { quality: Preset }) {
  const detail = presets[quality].detail
  return (
    <>
      <TrafficFleet count={presets[quality].flightCount} flying />
      <TrafficFleet count={8 + detail * 4} flying={false} />
      <RoboticWalkers count={6 + detail * 4} />
    </>
  )
}
