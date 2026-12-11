import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { seededRandom } from '../data/config'
import type { DistrictId } from '../data/districts'
import { useCity } from '../lib/store'
import { roboforgeArm, roboforgePose } from '../simulations/models'
import type { ArmAngles } from '../simulations/models'

type XYZ = [number, number, number]

const boxGeometry = new THREE.BoxGeometry()
const nodeGeometry = new THREE.IcosahedronGeometry(.5, 0)
const darkSteel = '#405671'
const silver = '#a1b6cb'

function Light({ pos, size, color, rotation }: { pos: XYZ; size: XYZ; color: string; rotation?: XYZ }) {
  return (
    <mesh geometry={boxGeometry} position={pos} scale={size} rotation={rotation}>
      <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(1.45)} />
    </mesh>
  )
}

function Metal({ pos, size, color = darkSteel, rotation }: { pos: XYZ; size: XYZ; color?: string; rotation?: XYZ }) {
  return (
    <mesh geometry={boxGeometry} position={pos} scale={size} rotation={rotation}>
      <meshStandardMaterial color={color} metalness={.48} roughness={.48} />
    </mesh>
  )
}

function Ring({ radius, thickness = .16, pos, color, rotation, faded = false }: {
  radius: number; thickness?: number; pos?: XYZ; color: string; rotation?: XYZ; faded?: boolean
}) {
  return (
    <mesh position={pos} rotation={rotation}>
      <torusGeometry args={[radius, thickness, 6, 64]} />
      <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(faded ? 1 : 1.53)}
        transparent={faded} opacity={faded ? .46 : 1} depthWrite={!faded} />
    </mesh>
  )
}

function Spin({ pos, speed = .35, axis = 'y', children }: {
  pos?: XYZ; speed?: number; axis?: 'x' | 'y' | 'z'; children: React.ReactNode
}) {
  const group = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (group.current && !useCity.getState().reduced) group.current.rotation[axis] += speed * Math.min(delta, .05)
  })
  return <group ref={group} position={pos}>{children}</group>
}

function outline(geometry: THREE.BufferGeometry) {
  const wire = new THREE.WireframeGeometry(geometry)
  geometry.dispose()
  return wire
}

const networkLines = outline(new THREE.IcosahedronGeometry(7.65, 1))
const nucleusEdges = outline(new THREE.OctahedronGeometry(3.2, 0))

function Nexus({ color }: { color: string }) {
  const nodes = useMemo(() => {
    const plan = new THREE.IcosahedronGeometry(7.65, 1)
    const points = plan.getAttribute('position')
    const unique = new Map<string, XYZ>()
    for (let i = 0; i < points.count; i++) {
      const coord: XYZ = [points.getX(i), points.getY(i), points.getZ(i)]
      unique.set(coord.map(value => Math.round(value * 100)).join('/'), coord)
    }
    plan.dispose()
    return [...unique.values()]
  }, [])

  return (
    <>
      <Ring pos={[0, 62.9, 0]} rotation={[Math.PI / 2, 0, 0]} radius={7.8} color={color} />
      <Spin pos={[0, 68.9, 0]} speed={.28}>
        <lineSegments geometry={networkLines}><lineBasicMaterial color={color} transparent opacity={.61} /></lineSegments>
        <mesh><icosahedronGeometry args={[6.7, 1]} /><meshBasicMaterial color="#318bd3" transparent opacity={.13} depthWrite={false} /></mesh>
        {nodes.filter((_, i) => i % 2 === 0).map((point, i) => (
          <mesh key={i} geometry={nodeGeometry} position={point} scale={.67}>
            <meshBasicMaterial color={color} />
          </mesh>
        ))}
      </Spin>
    </>
  )
}

function Quantum({ color }: { color: string }) {
  const specks = useMemo(() => {
    const random = seededRandom(217)
    const positions = new Float32Array(180 * 3)
    for (let i = 0; i < positions.length; i += 3) {
      const angle = random() * Math.PI * 2
      const radius = 5.1 + random() * 8.6
      positions[i] = Math.cos(angle) * radius
      positions[i + 1] = (random() - .5) * 9
      positions[i + 2] = Math.sin(angle) * radius
    }
    return positions
  }, [])

  return (
    <group position={[0, 26, -1]}>
      <Ring radius={13.2} thickness={.56} color="#8f65fc" />
      <Ring radius={13.9} color={color} faded />
      <Spin speed={.45}>
        <Ring radius={10.1} thickness={.31} color={color} rotation={[.52, .43, 0]} />
        <Ring radius={7.4} thickness={.22} color="#a875ff" rotation={[-.68, .45, .32]} />
        <Ring radius={5.9} color="#6cadff" rotation={[1.13, 0, 0]} />
        <lineSegments geometry={nucleusEdges}><lineBasicMaterial color="#f5dcff" /></lineSegments>
        <mesh><icosahedronGeometry args={[2.15, 1]} /><meshBasicMaterial color="#ba87ff" transparent opacity={.61} wireframe /></mesh>
        <points>
          <bufferGeometry><bufferAttribute attach="attributes-position" args={[specks, 3]} /></bufferGeometry>
          <pointsMaterial color={color} size={.24} transparent opacity={.63} depthWrite={false} blending={THREE.AdditiveBlending} />
        </points>
      </Spin>
    </group>
  )
}

const armScale = .078
const upperArmLength = roboforgeArm.upper * armScale
const forearmLength = roboforgeArm.forearm * armScale
const shoulderHeight = 2.5

function RoboArm({ pos, color, angles }: { pos: XYZ; color: string; angles?: ArmAngles }) {
  const base = useRef<THREE.Group>(null)
  const shoulder = useRef<THREE.Group>(null)
  const elbow = useRef<THREE.Group>(null)
  const time = useRef(0)
  useFrame((_, delta) => {
    if (angles || useCity.getState().reduced || !base.current || !shoulder.current || !elbow.current) return
    time.current += Math.min(.05, delta)
    base.current.rotation.y = Math.sin(time.current * .65) * .62
    shoulder.current.rotation.z = Math.sin(time.current * 1.1) * .49 - .31
    elbow.current.rotation.z = Math.cos(time.current * 1.45) * .43 - .77
  })
  return (
    <group position={pos}>
      <mesh position={[0, .5, 0]}><cylinderGeometry args={[2, 2.4, 1, 10]} /><meshStandardMaterial color="#b48060" /></mesh>
      <group ref={base} position={[0, 1.1, 0]}>
        <Metal pos={[0, .55, 0]} size={[1.8, 1.7, 1.72]} color="#d4813d" />
        <group ref={shoulder} position={[0, shoulderHeight - 1.1, 0]}
          rotation={[0, 0, angles ? THREE.MathUtils.degToRad(angles.shoulder - 90) : -.32]}>
          <Metal pos={[0, upperArmLength / 2, 0]} size={[1.3, upperArmLength + .1, 1]} color="#ee9850" />
          <Light pos={[0, upperArmLength / 2, .51]} size={[.24, 3.6, .11]} color={color} />
          <group ref={elbow} position={[0, upperArmLength, 0]}
            rotation={[0, 0, angles ? THREE.MathUtils.degToRad(angles.elbow) : -.75]}>
            <Metal pos={[0, 1.5, 0]} size={[.94, 3.05, .9]} color="#b65e43" />
            <Light pos={[0, 1.55, .46]} size={[.12, 2.6, .09]} color={color} />
            <Metal pos={[.34, forearmLength - .45, 0]} size={[.28, .9, .37]} color={silver} />
            <Metal pos={[-.34, forearmLength - .45, 0]} size={[.28, .9, .37]} color={silver} />
          </group>
        </group>
      </group>
    </group>
  )
}

function RooftopArm({ color }: { color: string }) {
  const angles = useCity(state => state.roboforgeAngles)
  const { reached } = roboforgePose(angles)
  return (
    <group name="Roboforge rooftop arm" position={[0, 26.7, 2.5]}>
      <RoboArm pos={[0, 0, 0]} color={color} angles={angles} />
      <Ring radius={roboforgeArm.radius * armScale} thickness={.085}
        pos={[roboforgeArm.target.x * armScale, shoulderHeight - roboforgeArm.target.y * armScale, 0]}
        color={reached ? '#6afaaa' : '#90a5be'} />
    </group>
  )
}

function FoundryConveyor({ color }: { color: string }) {
  const belt = useRef<THREE.Group>(null)
  const time = useRef(0)
  useFrame((_, delta) => {
    if (!belt.current || useCity.getState().reduced) return
    time.current += delta
    belt.current.children.forEach((child, i) => { child.position.x = ((i * 4 + time.current * 2.2) % 26) - 13 })
  })
  return (
    <group position={[0, 4.28, 15.5]}>
      <Light color={color} pos={[0, .04, 2.76]} size={[26, .04, .18]} />
      <Metal pos={[0, -.25, 0]} size={[27, .45, 5]} />
      <group ref={belt}>
        {[-12, -8, -4, 0, 4, 8, 12].map((x, i) => (
          <group key={x} position={[x, .6, 0]}>
            <Metal pos={[0, 0, 0]} size={[1.65, 1, 1.45]} color={i % 2 === 0 ? '#846477' : '#7c725f'} />
            <Light pos={[0, .51, 0]} size={[1.15, .09, .15]} color={color} />
          </group>
        ))}
      </group>
    </group>
  )
}

function Turbine({ pos, scale = 1, color }: { pos: XYZ; scale?: number; color: string }) {
  return (
    <group position={pos} scale={scale}>
      <mesh position={[0, 6, 0]}><cylinderGeometry args={[.29, .65, 12, 8]} /><meshStandardMaterial color="#9aacbd" metalness={.34} /></mesh>
      <Metal pos={[0, 11.9, .37]} size={[1.08, .83, 1.41]} color={silver} />
      <Spin pos={[0, 11.9, 1.18]} axis="z" speed={.61}>
        {[0, 1, 2].map(i => (
          <group rotation={[0, 0, i * Math.PI * 2 / 3]} key={i}>
            <Metal pos={[.35, 2.24, 0]} size={[.36, 4, .13]} rotation={[0, 0, -.12]} color="#bee0db" />
            <Light pos={[.61, 4.21, 0]} size={[.35, .18, .17]} color={color} />
          </group>
        ))}
      </Spin>
    </group>
  )
}

function SolarRack({ pos, offset }: { pos: XYZ; offset: number }) {
  const rack = useRef<THREE.Group>(null)
  const time = useRef(offset)
  useFrame((_, delta) => {
    if (!rack.current || useCity.getState().reduced) return
    time.current += Math.min(delta, .06)
    rack.current.rotation.x = .31 + Math.sin(time.current * .18) * .17
  })
  return (
    <group position={pos}>
      <Metal pos={[0, -.34, 0]} size={[.2, .68, .2]} color={silver} />
      <group rotation={[.31, 0, 0]} ref={rack}>
        <Metal pos={[0, 0, 0]} size={[4.6, .17, 2.7]} color="#416b9e" />
        <Light pos={[0, .102, 0]} size={[.085, .04, 2.6]} color="#63bac6" />
        <Light pos={[0, .105, .51]} size={[4.3, .04, .085]} color="#63bac6" />
      </group>
    </group>
  )
}

function GreenTerrace({ color }: { color: string }) {
  return (
    <>
      <Turbine pos={[-20.3, .8, -19]} scale={1.48} color={color} />
      <Turbine pos={[20, .8, -20]} scale={1.27} color={color} />
      <Turbine pos={[13, 31.7, 0]} scale={1.06} color={color} />
      {[-13, -7.5, -2, 3.5, 9, 14.5].map((x, index) => (
        <SolarRack key={x} pos={[x, 7.45, 16.3]} offset={index * .4} />
      ))}
    </>
  )
}

function Parallax({ color }: { color: string }) {
  return (
    <group position={[0, 15, 5]}>
      <Ring radius={9.9} thickness={.49} color={color} />
      <Ring radius={10.57} thickness={.14} color="#f195ff" />
      <Spin axis="z" speed={-.51}>
        <Ring radius={8.7} thickness={.19} rotation={[0, .37, .29]} color="#ffa3e9" faded />
      </Spin>
      <Spin speed={.37} pos={[0, .3, .18]}>
        <mesh position={[0, 3.66, 0]}><sphereGeometry args={[.94, 11, 8]} /><meshBasicMaterial color={color} wireframe /></mesh>
        <mesh position={[0, .9, 0]}><cylinderGeometry args={[1.2, .72, 3.65, 8]} /><meshBasicMaterial color={color} wireframe /></mesh>
        {[-1, 1].map(side => (
          <group key={side}>
            <Light pos={[side * 1.5, 1.08, 0]} size={[.27, 2.4, .28]} color={color} rotation={[0, 0, .38 * side]} />
            <Light pos={[side * .59, -1.47, 0]} size={[.27, 2.5, .28]} color={color} rotation={[0, 0, .13 * side]} />
          </group>
        ))}
      </Spin>
    </group>
  )
}

function AeroTerminal({ color }: { color: string }) {
  return (
    <group position={[0, 21, -5]}>
      <Ring radius={8.5} thickness={.21} color={color} rotation={[Math.PI / 2, 0, 0]} />
      <Light color={color} pos={[-2, .12, 0]} size={[.6, .11, 6]} />
      <Light color={color} pos={[2, .12, 0]} size={[.6, .11, 6]} />
      <Light color={color} pos={[0, .12, 0]} size={[4.2, .11, .6]} />
      {[0, 1, 2, 3].map(i => {
        const angle = i * Math.PI / 2 + Math.PI / 4
        return <Light color="#afd8ff" key={i} pos={[Math.sin(angle) * 9.7, .23, Math.cos(angle) * 9.7]} size={[.47, .24, .47]} />
      })}
      <Spin pos={[-15, 14.5, -8]} speed={.31}>
        <Metal pos={[0, .45, 0]} size={[8, .34, .8]} color={silver} />
        <Light pos={[0, .5, .46]} size={[7.5, .13, .16]} color={color} />
      </Spin>
    </group>
  )
}

function Sentinel({ color }: { color: string }) {
  const scanner = useRef<THREE.Group>(null)
  const t = useRef(0)
  useFrame((_, delta) => {
    if (scanner.current && !useCity.getState().reduced) {
      t.current += Math.min(delta, .05) * .7
      scanner.current.position.y = 3.6 + Math.sin(t.current) * 2.35
    }
  })
  return (
    <>
      <group ref={scanner} position={[0, 4, 20.55]}>
        <Light pos={[0, 0, 0]} size={[14, .14, .15]} color={color} />
        <mesh position={[0, -.5, 0]}>
          <planeGeometry args={[14, 1.1]} /><meshBasicMaterial color={color} transparent opacity={.18} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <Spin pos={[0, 42.1, 0]} speed={-.42}>
        <Ring radius={4.2} color={color} rotation={[1.1, .14, 0]} />
        <mesh><octahedronGeometry args={[3.5, 1]} /><meshBasicMaterial color={color} wireframe transparent opacity={.68} /></mesh>
      </Spin>
      {[-13, -6.5, 0, 6.5, 13].map(x => <Light key={x} pos={[x, 24, 11.96]} size={[.3, 4, .13]} color={color} />)}
    </>
  )
}

function Horizon({ color }: { color: string }) {
  return (
    <>
      <group position={[-6, 6.7, -4]}>
        <mesh position={[0, 19.5, 0]}><cylinderGeometry args={[2.17, 3.3, 39, 12]} /><meshStandardMaterial color="#d9e9f8" metalness={.51} roughness={.29} /></mesh>
        <mesh position={[0, 42.9, 0]}><coneGeometry args={[2.19, 7.8, 12]} /><meshStandardMaterial color="#e8f4ff" metalness={.51} roughness={.27} /></mesh>
        {[7, 20, 35].map(level => (
          <Ring key={level} radius={3.36 - .027 * level} thickness={.18} pos={[0, level, 0]} rotation={[Math.PI / 2, 0, 0]} color="#8bb9ff" />
        ))}
        {[-1, 1].map(side => <Metal key={side} pos={[side * 2.8, 5.8, 0]} size={[1.3, 11.8, 1.75]} rotation={[0, 0, side * .13]} color={silver} />)}
      </group>
      <group position={[0, 66, -3]}>
        <Ring radius={12.2} thickness={.16} rotation={[1.08, .14, -.3]} color="#7aa9ff" faded />
        <Spin speed={.37}>
          <group position={[9.4, 1, 0]} rotation={[.17, .27, .4]}>
            <Metal pos={[0, 0, 0]} size={[2, 1.4, 1.2]} color={silver} />
            <Metal pos={[-2.3, .1, 0]} size={[2.5, .1, 1.45]} color="#4968b3" />
            <Metal pos={[2.3, .1, 0]} size={[2.5, .1, 1.45]} color="#4968b3" />
            <Light pos={[0, 0, .63]} size={[.8, .44, .09]} color={color} />
          </group>
        </Spin>
      </group>
    </>
  )
}

export function LandmarkDecor({ id, color }: { id: DistrictId; color: string }) {
  switch (id) {
    case 'nexus': return <Nexus color={color} />
    case 'quantum': return <Quantum color={color} />
    case 'roboforge': return <><RoboArm pos={[-8.4, 4.3, 15]} color={color} /><RooftopArm color={color} /><FoundryConveyor color={color} /></>
    case 'green': return <GreenTerrace color={color} />
    case 'neuralink': return <Parallax color={color} />
    case 'skyport': return <AeroTerminal color={color} />
    case 'shield': return <Sentinel color={color} />
    case 'orbital': return <Horizon color={color} />
  }
}

export function CitySign({ name, line, color, position, scale = 1, rotation = 0 }: {
  name: string; line: string; color: string; position: XYZ; scale?: number; rotation?: number
}) {
  const material = useRef<THREE.MeshBasicMaterial>(null)
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 144
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#071526'
      ctx.fillRect(0, 0, 512, 144)
      ctx.strokeStyle = color
      ctx.lineWidth = 5
      ctx.strokeRect(4, 4, 504, 136)
      ctx.fillStyle = color
      ctx.font = 'bold 43px sans-serif'
      ctx.textBaseline = 'middle'
      ctx.fillText(name.toUpperCase(), 22, 58, 467)
      ctx.fillStyle = '#bcd9f2'
      ctx.font = '22px monospace'
      ctx.fillText(line.toUpperCase(), 22, 104, 467)
      ctx.globalAlpha = .19
      for (let y = 3; y < 144; y += 5) ctx.fillRect(6, y, 500, 1)
    }
    const result = new THREE.CanvasTexture(canvas)
    result.colorSpace = THREE.SRGBColorSpace
    result.anisotropy = 4
    return result
  }, [name, line, color])

  useEffect(() => () => texture.dispose(), [texture])
  useFrame(({ clock }) => {
    if (!material.current || useCity.getState().reduced) return
    const value = 1.04 + Math.sin(clock.elapsedTime * 2.6 + position[0] * 0.03) * .045
    material.current.color.setScalar(value)
  })

  return (
    <mesh position={position} scale={scale} rotation={[0, rotation, 0]}>
      <planeGeometry args={[11.6, 3.26]} /><meshBasicMaterial ref={material} map={texture} side={THREE.DoubleSide} />
    </mesh>
  )
}

function PlazaBeacons() {
  const opal = '#64edff'
  return (
    <>
      <mesh position={[0, .21, 0]} receiveShadow>
        <cylinderGeometry args={[28.8, 29.4, .41, 64]} /><meshStandardMaterial color="#344961" metalness={.37} roughness={.52} />
      </mesh>
      <mesh position={[0, .52, 0]} receiveShadow>
        <cylinderGeometry args={[20.5, 22, .62, 64]} /><meshStandardMaterial color="#1c344d" metalness={.48} roughness={.46} />
      </mesh>
      <mesh position={[0, .99, 0]}>
        <cylinderGeometry args={[10.3, 11.4, .75, 44]} /><meshStandardMaterial color="#486483" metalness={.41} roughness={.43} />
      </mesh>
      {[10.8, 20.9, 23.7, 28.5].map((radius, i) => (
        <Ring key={radius} radius={radius} thickness={i === 3 ? .09 : i % 2 ? .11 : .16}
          pos={[0, i === 0 ? 1.39 : i === 1 ? .83 : .46, 0]} color={i === 2 ? '#b376ff' : opal} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {[0, 1, 2, 3, 4, 5, 6, 7].map(i => {
        const angle = Math.PI * i / 4
        return (
          <group key={i} rotation={[0, angle, 0]}>
            <Metal pos={[0, .72, 27]} size={[2.1, .6, 2.4]} color="#597391" />
            <Light pos={[0, 1.05, 27]} size={[1.88, .1, 2.1]} color={opal} />
            <Metal pos={[0, 2.2, 18.4]} size={[.44, 2.78, .44]} color="#7696ad" />
            <Light pos={[0, 3.71, 18.4]} size={[.42, .23, .43]} color={i % 2 ? '#a384ff' : opal} />
          </group>
        )
      })}
      <mesh position={[0, 6, 0]}>
        <cylinderGeometry args={[1.27, 3.9, 10.4, 8]} /><meshStandardMaterial color="#5d819b" metalness={.62} roughness={.42} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
        <group key={i} rotation={[0, i * Math.PI / 4, 0]}>
          <Metal pos={[0, 5.45, 2.55]} size={[.58, 9.15, .48]} rotation={[.23, 0, 0]} color="#3a5470" />
          <Light pos={[0, 5.34, 2.85]} size={[.16, 8.1, .19]} rotation={[.23, 0, 0]} color={opal} />
        </group>
      ))}
      <Spin pos={[0, 15.4, 0]} speed={.35}>
        <mesh><octahedronGeometry args={[4.28, 0]} /><meshStandardMaterial color="#5ef4ff" emissive="#2aa9c8" emissiveIntensity={.71} roughness={.19} metalness={.47} /></mesh>
        <Ring radius={7.8} thickness={.155} color={opal} rotation={[1.35, -.29, .2]} />
        <Ring radius={6.55} thickness={.12} color="#a178ff" rotation={[.68, .43, .1]} />
        <Ring radius={5.8} thickness={.12} color={opal} rotation={[.42, .96, 1.1]} faded />
      </Spin>
      <mesh position={[0, 7.9, 0]}>
        <cylinderGeometry args={[3.6, 1.3, 13.6, 24, 1, true]} />
        <meshBasicMaterial color={opal} transparent opacity={.092} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </>
  )
}

export function Plaza() {
  return (
    <group name="Central Plaza">
      <PlazaBeacons />
      <CitySign name="Central Plaza" line="Civic hub / 00" color="#61efff" position={[-17.5, 2.38, 6.8]} scale={.52} />
      <CitySign name="Central Plaza" line="Civic hub / 00" color="#61efff" position={[17.5, 2.38, -6.8]} scale={.52} rotation={Math.PI} />
    </group>
  )
}
