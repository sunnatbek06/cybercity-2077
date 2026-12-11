import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { presets, roadCoordinates, seededRandom } from '../data/config'
import type { Preset, Weather } from '../data/config'
import { playCue } from '../lib/audio'
import { useCity } from '../lib/store'

const weatherLook = {
  night: { fog: '#1c3454', near: 136, far: 485, sky: '#669ad7', ground: '#514982', key: '#a0d4ff', fill: '#976afe', sun: [55, 105, 45], bright: 1.04, beam: 1.31 },
  rain: { fog: '#23415b', near: 72, far: 330, sky: '#6591b8', ground: '#463d6a', key: '#a5c9f3', fill: '#6cb6e4', sun: [51, 99, 30], bright: .79, beam: 1.12 },
  sunset: { fog: '#9f668b', near: 112, far: 470, sky: '#f0aeb4', ground: '#775788', key: '#ffc278', fill: '#b880ff', sun: [-93, 42, -71], bright: 1.23, beam: 2.28 },
} satisfies Record<Weather, {
  fog: string; near: number; far: number; sky: string; ground: string; key: string; fill: string;
  sun: [number, number, number]; bright: number; beam: number
}>

const skyVertex = `
varying vec3 vWorld;
void main() {
  vWorld = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const skyFragment = `
varying vec3 vWorld;
uniform float sunset;
uniform float rain;
uniform float flash;
uniform vec3 fogColor;

float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 uv) {
  vec2 cell = floor(uv);
  vec2 t = fract(uv);
  t = t*t*(3.0-2.0*t);
  return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),t.x),
    mix(hash(cell+vec2(0.,1.)),hash(cell+vec2(1.)),t.x),t.y);
}
void main() {
  vec3 direction = normalize(vWorld);
  float height = max(0., direction.y);
  float skyline = pow(1.0-height, 5.2);
  vec3 zenith = mix(vec3(.004,.011,.034),vec3(.094,.040,.138),sunset);
  vec3 rgb = mix(zenith, fogColor, skyline);
  vec3 west = normalize(vec3(-.82,.091,-.47));
  float sun = max(0., dot(direction,west));
  rgb += sunset * (pow(sun,38.)*vec3(.72,.19,.078) + smoothstep(.9987,.9992,sun)*vec3(3.2,1.22,.48)) * smoothstep(0.0,.04,height);
  vec2 cloudUV = direction.xz * 5.0 / max(.27, height + .23);
  float cloud = noise(cloudUV) * .56 + noise(cloudUV * 2.6) * .29 + noise(cloudUV * 6.1) * .15;
  rgb += (smoothstep(.52,.78,cloud) - .12) * (.11 + rain * .13) * (1.0 - height) * smoothstep(0.0,.12,height) * mix(vec3(.28,.40,.64),vec3(.8,.36,.52),sunset);
  vec2 starUv = direction.xz * 234.0 / max(.41,height+.11);
  float star = step(.997,hash(floor(starUv))) * (1.0-smoothstep(.02,.18,length(fract(starUv)-.5)));
  rgb += vec3(.52,.71,1.) * star * (1.0-sunset) * (1.0-rain) * smoothstep(.14,.67,height);
  rgb += vec3(.18,.27,.42) * flash;
  gl_FragColor = vec4(rgb, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

function Atmosphere({ quality }: { quality: Preset }) {
  const dome = useRef<THREE.ShaderMaterial>(null)
  const ambient = useRef<THREE.HemisphereLight>(null)
  const key = useRef<THREE.DirectionalLight>(null)
  const rim = useRef<THREE.DirectionalLight>(null)
  const ground = useRef<THREE.MeshStandardMaterial>(null)
  const scene = useThree(state => state.scene)
  const currentFog = useMemo(() => new THREE.Fog(weatherLook.night.fog, weatherLook.night.near, weatherLook.night.far), [])
  const cache = useMemo(() => ({ color: new THREE.Color(), position: new THREE.Vector3() }), [])
  const stormTime = useRef(0)
  const sky = useMemo(() => ({ sunset: { value: 0 }, rain: { value: 0 }, flash: { value: 0 }, fogColor: { value: currentFog.color } }), [currentFog])
  const shadowSize = presets[quality].shadow

  useLayoutEffect(() => {
    const original = scene.fog
    scene.fog = currentFog
    return () => { scene.fog = original }
  }, [currentFog, scene])

  useFrame((_, elapsed) => {
    const delta = Math.min(elapsed, .08)
    const state = useCity.getState()
    const weather = state.settings.weather
    const look = weatherLook[weather]
    const fade = state.reduced ? 1 : 1 - Math.exp(-delta * 2.2)
    const { color, position } = cache
    currentFog.color.lerp(color.set(look.fog), fade)
    currentFog.near = THREE.MathUtils.lerp(currentFog.near, look.near, fade)
    currentFog.far = THREE.MathUtils.lerp(currentFog.far, look.far, fade)
    let flash = 0
    if (weather === 'rain' && !state.reduced && state.phase === 'explore') {
      const previous = stormTime.current
      stormTime.current = (stormTime.current + delta) % 18.5
      if (stormTime.current < previous) playCue('thunder')
      if (state.settings.flashes && stormTime.current < 1 && previous > 0) {
        flash = .56 * Math.sin(Math.PI * stormTime.current)
      }
    } else stormTime.current = 2
    if (dome.current) {
      const { sunset, rain, flash: glow } = dome.current.uniforms
      sunset.value = THREE.MathUtils.lerp(sunset.value, weather === 'sunset' ? 1 : 0, fade)
      rain.value = THREE.MathUtils.lerp(rain.value, weather === 'rain' ? 1 : 0, fade)
      glow.value = flash
    }
    if (ambient.current) {
      ambient.current.color.lerp(color.set(look.sky), fade)
      ambient.current.groundColor.lerp(color.set(look.ground), fade)
      ambient.current.intensity = THREE.MathUtils.lerp(ambient.current.intensity, look.bright + flash * .52, fade)
    }
    if (key.current) {
      key.current.color.lerp(color.set(look.key), fade)
      key.current.intensity = THREE.MathUtils.lerp(key.current.intensity, look.beam + flash, fade)
      key.current.position.lerp(position.set(...look.sun), fade)
    }
    if (rim.current) rim.current.color.lerp(color.set(look.fill), fade)
    if (ground.current) ground.current.color.lerp(color.set(weather === 'sunset' ? '#2a2036' : '#122036'), fade)
  })

  return (
    <>
      <mesh scale={1180} frustumCulled={false} renderOrder={-2}>
        <sphereGeometry args={[1, 36, 20]} />
        <shaderMaterial ref={dome} vertexShader={skyVertex} fragmentShader={skyFragment} uniforms={sky}
          side={THREE.BackSide} depthWrite={false} />
      </mesh>
      <hemisphereLight ref={ambient} args={['#6ca0de', '#514982', 1.04]} />
      <directionalLight ref={key} color="#a0d4ff" intensity={1.31} position={[55, 105, 45]} castShadow={shadowSize > 0}
        shadow-mapSize={[Math.max(1, shadowSize), Math.max(1, shadowSize)]}
        shadow-camera-left={-57} shadow-camera-right={57} shadow-camera-top={57} shadow-camera-bottom={-57}
        shadow-camera-near={8} shadow-camera-far={300} shadow-bias={-.0007} shadow-normalBias={.2} />
      <directionalLight ref={rim} position={[-69, 41, -83]} color="#976afe" intensity={.94} />
      <mesh position={[0, -.44, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={shadowSize > 0}>
        <planeGeometry args={[4400, 4400]} />
        <meshStandardMaterial ref={ground} color="#122036" roughness={.89} />
      </mesh>
    </>
  )
}

const rainVertex = `
uniform float uTime;
varying float vFade;
void main() {
  float level = mod(position.y - uTime * (57.0 + fract(position.x * .173) * 18.0), 116.0) - 58.0;
  float depth = 8.0 + (position.z + 78.0) * .70;
  float spread = .39 + depth * .0105;
  vec3 drop = vec3((position.x + level * .23) * spread, level * spread, -depth);
  vFade = smoothstep(9.0, 16.0, depth) * (1.0 - smoothstep(69.0, 117.0, depth));
  gl_Position = projectionMatrix * vec4(drop, 1.0);
}
`
const rainFragment = `
uniform float uOpacity;
varying float vFade;
void main() {
  gl_FragColor = vec4(.46,.78,1.,vFade * uOpacity);
  #include <colorspace_fragment>
}
`

function Rain({ quality }: { quality: Preset }) {
  const count = presets[quality].rain
  const positions = useMemo(() => {
    const random = seededRandom(7708)
    const data = new Float32Array(count * 6)
    for (let i = 0; i < count; i++) {
      const j = i * 6
      const x = (random() - .5) * 156
      const y = random() * 111 + 1.5
      const z = (random() - .5) * 156
      data.set([x, y, z, x, y + (1.5 + random() * 1.2), z], j)
    }
    return data
  }, [count])
  const ref = useRef<THREE.LineSegments>(null)
  const material = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  }), [])
  useFrame((_, delta) => {
    const { settings, reduced } = useCity.getState()
    const raining = settings.weather === 'rain'
    const dt = Math.min(delta, .05)
    if (!material.current || !ref.current) return
    // Fiber keeps its own uniform records when applying ShaderMaterial props.
    const { uTime, uOpacity } = material.current.uniforms
    if (raining && !reduced) uTime.value += dt
    uOpacity.value = reduced
      ? (raining ? .17 : 0)
      : THREE.MathUtils.damp(uOpacity.value, raining ? .56 : 0, 3, dt)
    ref.current.visible = uOpacity.value > .01
  })

  return (
    <lineSegments ref={ref} frustumCulled={false} visible={false} renderOrder={2} name="Rain particles">
      <bufferGeometry><bufferAttribute attach="attributes-position" key={count} args={[positions, 3]} /></bufferGeometry>
      <shaderMaterial ref={material} vertexShader={rainVertex} fragmentShader={rainFragment} uniforms={uniforms}
        transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </lineSegments>
  )
}

function RoadReflections() {
  const strips = useRef<THREE.InstancedMesh>(null)
  const material = useRef<THREE.MeshBasicMaterial>(null)
  const variations = useMemo(() => {
    const random = seededRandom(207792)
    return roadCoordinates.flatMap((road, index) => Array.from({ length: 16 }, (_, i) => ({
      x: (i - 7.5) * 24 + (random() - .5) * 13,
      z: road + (random() - .5) * 8.9,
      width: 8.8 + random() * 21,
      depth: .68 + random() * 1.37,
      tint: ['#51dfff', '#6176ff', '#b250f1', '#f164ad'][(i + index * 3) % 4],
    })))
  }, [])
  const gradient = useMemo(() => {
    const size = 32
    const data = new Uint8Array(size * size * 4)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const px = Math.abs(x / (size - 1) * 2 - 1)
        const py = Math.abs(y / (size - 1) * 2 - 1)
        const brightness = (1 - px) ** 1.6 * (1 - py) ** 2.9
        data.set([255, 255, 255, Math.round(255 * brightness)], (y * size + x) * 4)
      }
    }
    const texture = new THREE.DataTexture(data, size, size)
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.needsUpdate = true
    return texture
  }, [])

  useEffect(() => () => gradient.dispose(), [gradient])
  useLayoutEffect(() => {
    const mesh = strips.current
    if (!mesh) return
    const object = new THREE.Object3D()
    const color = new THREE.Color()
    variations.forEach((strip, index) => {
      for (const flip of [false, true]) {
        object.position.set(flip ? strip.z : strip.x, .125, flip ? strip.x : strip.z)
        object.rotation.set(-Math.PI / 2, 0, flip ? Math.PI / 2 : 0)
        object.scale.set(strip.width, strip.depth, 1)
        object.updateMatrix()
        mesh.setMatrixAt(index * 2 + Number(flip), object.matrix)
        mesh.setColorAt(index * 2 + Number(flip), color.set(strip.tint))
      }
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [variations])

  useFrame((_, delta) => {
    if (!material.current) return
    const weather = useCity.getState().settings.weather
    const target = weather === 'rain' ? .78 : weather === 'sunset' ? .24 : .42
    material.current.opacity = THREE.MathUtils.damp(material.current.opacity, target, 2.5, delta)
  })

  return (
    <instancedMesh ref={strips} args={[undefined, undefined, variations.length * 2]} frustumCulled={false}>
      <planeGeometry />
      <meshBasicMaterial ref={material} map={gradient} transparent opacity={.42} depthWrite={false} blending={THREE.AdditiveBlending} />
    </instancedMesh>
  )
}

function SkylineDust({ quality }: { quality: Preset }) {
  const count = quality === 'ultra' ? 780 : 340
  const points = useMemo(() => {
    const random = seededRandom(2077)
    return Float32Array.from({ length: count * 3 }, (_, index) =>
      index % 3 === 1 ? random() ** 1.8 * 115 + 1 : (random() - .5) * 443)
  }, [count])
  const particles = useRef<THREE.Points>(null)
  useFrame((_, delta) => {
    if (particles.current && !useCity.getState().reduced) particles.current.rotation.y += Math.min(delta, .05) * .009
  })
  return (
    <points ref={particles}>
      <bufferGeometry><bufferAttribute key={count} attach="attributes-position" args={[points, 3]} /></bufferGeometry>
      <pointsMaterial color="#81c8ec" size={quality === 'ultra' ? .22 : .17} transparent opacity={.32}
        depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

export function Environment({ quality }: { quality: Preset }) {
  return (
    <>
      <Atmosphere quality={quality} />
      <RoadReflections />
      {quality !== 'low' && <SkylineDust quality={quality} />}
      <Rain quality={quality} />
    </>
  )
}
