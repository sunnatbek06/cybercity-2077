import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { cityPlan } from './plan'
import type { CityChunk } from './plan'
import { useCity } from '../lib/store'
import type { Preset } from '../data/config'
import { presets } from '../data/config'

type Shape = keyof CityChunk['pieces']

function chamferedTower() {
  const face = new THREE.Shape()
  const chamfer = .1
  face.moveTo(-.5 + chamfer, -.5)
  face.lineTo(.5 - chamfer, -.5)
  face.lineTo(.5, -.5 + chamfer)
  face.lineTo(.5, .5 - chamfer)
  face.lineTo(.5 - chamfer, .5)
  face.lineTo(-.5 + chamfer, .5)
  face.lineTo(-.5, .5 - chamfer)
  face.lineTo(-.5, -.5 + chamfer)
  face.closePath()
  const geometry = new THREE.ExtrudeGeometry(face, { depth: 1, bevelEnabled: false, curveSegments: 1 })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, -.5, 0)
  return geometry
}

const facadeVertex = `
varying vec2 vMeters;
varying vec3 vColor;
varying float vDepth;
varying float vSeed;
void main() {
  vec4 view = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  vDepth = -view.z;
  vec2 size = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
  vMeters = uv * size;
  vColor = instanceColor;
  vSeed = dot(instanceMatrix[3].xz, vec2(0.217, 0.389));
}
`

const facadeFragment = `
uniform float uTime;
uniform float uGlow;
uniform vec3 uFog;
uniform vec2 uFogRange;
varying vec2 vMeters;
varying vec3 vColor;
varying float vDepth;
varying float vSeed;

float hash21(vec2 p) {
  return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453);
}

void main() {
  vec2 cell = vMeters / vec2(2.7, 3.06);
  vec2 floorID = floor(cell);
  vec2 pane = fract(cell);
  float level = hash21(floorID + vec2(vSeed));
  float edge = max(fwidth(cell.x), fwidth(cell.y)) * 0.62;
  float shape = smoothstep(0.09 - edge, 0.09 + edge, pane.x)
    * (1.0 - smoothstep(0.88 - edge, 0.88 + edge, pane.x))
    * smoothstep(0.24 - edge, 0.24 + edge, pane.y)
    * (1.0 - smoothstep(0.79 - edge, 0.79 + edge, pane.y));
  float beam = (1.0-smoothstep(0.03, 0.06, abs(pane.x - 0.52)));
  float slab = (1.0-smoothstep(0.015, 0.045, abs(pane.y - 0.19)));
  float louvres = smoothstep(0.39, 0.5, sin(pane.y * 96.0) * 0.5 + 0.5);
  float skyline = 0.59 + 0.41 * (1.0 - pane.y);
  vec3 steel = vec3(0.026, 0.047, 0.078) * skyline + vColor * 0.037;
  steel += vec3(0.023, 0.028, 0.041) * (beam + slab * 0.7);
  vec3 room = mix(vColor, vec3(1.0, 0.72, 0.41), step(0.90, level) * 0.8);
  float occupied = step(0.48, level);
  float blink = 0.89 + 0.11 * sin(uTime * 0.76 + level * 29.0 + floorID.x);
  float reflection = hash21(vec2(floorID.x, vSeed)) * 0.28 + 0.09;
  vec3 tint = vec3(0.009, 0.019, 0.035) + vColor * reflection * 0.12;
  vec3 lit = tint + room * occupied * (0.20 + level * 0.65) * uGlow * blink * skyline * (0.82 + louvres * 0.18);
  vec3 rgb = mix(steel, lit, shape * (1.0 - beam * 0.57));
  rgb = mix(rgb, uFog, smoothstep(uFogRange.x, uFogRange.y, vDepth));
  gl_FragColor = vec4(rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

function asphalt() {
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: .12, roughness: .74 })
  material.onBeforeCompile = shader => {
    shader.vertexShader = `varying vec2 vAsphalt;
` + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vAsphalt = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xz;`,
    )
    shader.fragmentShader = `varying vec2 vAsphalt;
    float aggregate(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    ` + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float fine = aggregate(floor(vAsphalt * 26.0));
      float coarse = aggregate(floor(vAsphalt * vec2(0.78, 1.22)));
      float detail = 1.0 - smoothstep(0.3, 1.95, length(fwidth(vAsphalt * 26.0)));
      float grooves = aggregate(floor(vAsphalt * vec2(10.0, 0.29)));
      diffuseColor.rgb *= 0.9 + detail * (fine - 0.5) * 0.24 + coarse * 0.14 + grooves * 0.08;`,
    )
  }
  material.customProgramCacheKey = () => 'city-asphalt'
  return material
}

function createArchitecture() {
  const box = new THREE.BoxGeometry()
  const materials = {
    tower: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: .28, roughness: .57 }),
    metal: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: .33, roughness: .49 }),
    light: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    plant: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .88, flatShading: true }),
    road: asphalt(),
    glass: new THREE.ShaderMaterial({
      vertexShader: facadeVertex,
      fragmentShader: facadeFragment,
      uniforms: {
        uTime: { value: 0 },
        uGlow: { value: 1 },
        uFog: { value: new THREE.Color('#23394f') },
        uFogRange: { value: new THREE.Vector2(114, 440) },
      },
    }),
  }
  return {
    geometry: {
      tower: chamferedTower(),
      metal: box,
      light: box,
      plant: new THREE.IcosahedronGeometry(.6, 1),
      road: box,
      glass: new THREE.PlaneGeometry(),
    },
    materials,
  }
}

function InstanceBatch({ pieces, geometry, material, bright, shadows, receiveShadow, kind }: {
  pieces: CityChunk['pieces'][Shape]
  geometry: THREE.BufferGeometry
  material: THREE.Material
  bright: boolean
  shadows: boolean
  receiveShadow: boolean
  kind: Shape
}) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree(state => state.invalidate)

  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return
    const object = new THREE.Object3D()
    const color = new THREE.Color()
    for (const [index, piece] of pieces.entries()) {
      object.position.set(...piece.position)
      object.scale.set(...piece.size)
      object.rotation.y = piece.angle
      object.updateMatrix()
      target.setMatrixAt(index, object.matrix)
      color.set(piece.color)
      if (bright) color.multiplyScalar(1.24)
      target.setColorAt(index, color)
    }
    target.instanceMatrix.needsUpdate = true
    if (target.instanceColor) target.instanceColor.needsUpdate = true
    target.computeBoundingSphere()
    invalidate()
  }, [pieces, bright, invalidate])

  return <instancedMesh ref={mesh} args={[geometry, material, pieces.length]} castShadow={shadows} receiveShadow={receiveShadow} name={kind} />
}

export function Architecture({ quality }: { quality: Preset }) {
  const palette = useMemo(createArchitecture, [])
  const shadow = presets[quality].shadow > 0
  const time = useRef(0)
  useLayoutEffect(() => () => {
    for (const geometry of new Set(Object.values(palette.geometry))) geometry.dispose()
    for (const material of Object.values(palette.materials)) material.dispose()
  }, [palette])

  useFrame(({ scene }, delta) => {
    const { reduced, settings } = useCity.getState()
    const dusk = settings.weather === 'sunset'
    const rain = settings.weather === 'rain'
    if (!reduced) time.current += Math.min(delta, .05)
    const glass = palette.materials.glass.uniforms
    glass.uTime.value = time.current
    glass.uGlow.value = THREE.MathUtils.damp(glass.uGlow.value, dusk ? .62 : rain ? 1.27 : 1.08, 2, delta)
    if (scene.fog instanceof THREE.Fog) {
      glass.uFog.value.copy(scene.fog.color)
      glass.uFogRange.value.set(scene.fog.near, scene.fog.far)
    }
    palette.materials.road.roughness = THREE.MathUtils.damp(palette.materials.road.roughness, rain ? .26 : .71, 2, delta)
  })

  return (
    <group name="Procedural architecture">
      {cityPlan.chunks.map(chunk => (
        <group key={chunk.id} name={chunk.id}>
          {(Object.keys(chunk.pieces) as Shape[]).map(kind => {
            const pieces = chunk.pieces[kind]
            const distant = chunk.id.startsWith('skyline')
            if (pieces.length === 0 || (distant && quality === 'low' && kind === 'light')) return null
            return (
              <InstanceBatch key={kind} pieces={pieces} geometry={palette.geometry[kind]}
                material={palette.materials[kind]} kind={kind} bright={kind === 'light'}
                shadows={shadow && !distant && kind === 'tower'} receiveShadow={shadow && (kind === 'road' || kind === 'tower')} />
            )
          })}
        </group>
      ))}
    </group>
  )
}
