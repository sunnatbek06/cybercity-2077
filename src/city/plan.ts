import { blockCoordinates, cityBoundary, clamp, roadCoordinates, roadWidth, seededRandom } from '../data/config'
import { districts } from '../data/districts'
import type { District } from '../data/districts'

type Shape = 'tower' | 'metal' | 'light' | 'plant' | 'road' | 'glass'
type Vector = [number, number, number]

interface Piece {
  position: Vector
  size: Vector
  color: string
  angle: number
}

export interface CityChunk {
  id: string
  pieces: Record<Shape, Piece[]>
}

export interface Obstacle {
  x: number
  z: number
  w: number
  d: number
  low: number
  high: number
}

interface CityPlan {
  chunks: CityChunk[]
  obstacles: Obstacle[]
}

interface Block {
  chunk: CityChunk
  x: number
  z: number
}

const random = seededRandom(20772)
const city: CityPlan = { chunks: [], obstacles: [] }

function newChunk(id: string): CityChunk {
  const chunk: CityChunk = { id, pieces: { tower: [], metal: [], light: [], plant: [], road: [], glass: [] } }
  city.chunks.push(chunk)
  return chunk
}

function part(chunk: CityChunk, shape: Shape, position: Vector, size: Vector, color: string, angle = 0) {
  chunk.pieces[shape].push({ position, size, color, angle })
}

function addObstacle(x: number, z: number, width: number, depth: number, bottom: number, height: number) {
  city.obstacles.push({ x, z, w: width, d: depth, low: bottom, high: bottom + height })
}

function metal({ chunk, x, z }: Block, offset: Vector, size: Vector, color = '#35435d', angle = 0) {
  part(chunk, 'metal', [x + offset[0], offset[1], z + offset[2]], size, color, angle)
}

function light({ chunk, x, z }: Block, offset: Vector, size: Vector, color: string, angle = 0) {
  part(chunk, 'light', [x + offset[0], offset[1], z + offset[2]], size, color, angle)
}

function tree(block: Block, x: number, z: number, height: number, color: string, base = .3) {
  metal(block, [x, base + height * .34, z], [.25, height * .7, .25], '#51415b')
  const upper = base + height * .72
  part(block.chunk, 'plant', [block.x + x, upper + height * .21, block.z + z], [height * .77, height * .83, height * .74], color)
  part(block.chunk, 'plant', [block.x + x - height * .26, upper - height * .08, block.z + z + height * .16], [height * .61, height * .58, height * .62], color)
  part(block.chunk, 'plant', [block.x + x + height * .22, upper, block.z + z + height * .21], [height * .63, height * .54, height * .66], color)
}

function shaft(block: Block, bottom: number, height: number, width: number, depth: number,
  accent: string, options: { glass?: boolean; rib?: boolean; color?: string; obstacle?: boolean } = {}) {
  const { chunk, x, z } = block
  const { glass = true, rib = true, color = '#1c3047', obstacle = true } = options
  const y = bottom + height / 2
  part(chunk, 'tower', [x, y, z], [width, height, depth], color)
  if (obstacle) addObstacle(x, z, width, depth, bottom, height)

  if (glass && height >= 3) {
    const wallHeight = height - Math.min(1.15, height * .19)
    const faces = [
      { offset: [0, 0, depth / 2 + .025], width: width * .8, y: 0 },
      { offset: [0, 0, -(depth / 2 + .025)], width: width * .8, y: Math.PI },
      { offset: [width / 2 + .025, 0, 0], width: depth * .8, y: Math.PI / 2 },
      { offset: [-(width / 2 + .025), 0, 0], width: depth * .8, y: -Math.PI / 2 },
    ]
    for (const face of faces) {
      const [dx, , dz] = face.offset
      part(chunk, 'glass', [x + dx, y, z + dz], [face.width, wallHeight, 1], accent, face.y)
    }
  }

  if (rib) {
    part(chunk, 'tower', [x, bottom + height - .32, z], [width + .56, .79, depth + .56], '#3f536c')
    light(block, [0, bottom + height - .37, depth * .5 + .33], [width * .73, .13, .11], accent)
    light(block, [width * .5 + .33, bottom + height - .37, 0], [.11, .13, depth * .73], accent)
  }
}

function rooftop(block: Block, y: number, width: number, depth: number, accent: string) {
  metal(block, [-width * .2, y + .56, 0], [width * .21, 1.12, depth * .39], '#40607a')
  metal(block, [width * .12, y + .37, -depth * .12], [width * .19, .74, depth * .2], '#213952')
  for (let i = -1; i <= 1; i++) {
    metal(block, [-width * .2 + i * .55, y + 1.12, 0], [.19, .18, depth * .31], '#89a2bd')
  }
  const antenna = 2 + random() * 6
  metal(block, [width * .21, y + antenna / 2, depth * .08], [.19, antenna, .19], '#617b96')
  light(block, [width * .21, y + antenna, depth * .08], [.34, .5, .34], accent)
}

function fins(block: Block, width: number, depth: number, y: number, height: number, accent: string) {
  for (const sign of [-1, 1]) {
    metal(block, [sign * width * .37, y, depth * .502], [.52, height, .44], '#53768a')
    light(block, [sign * width * .38, y, depth * .51 + .24], [.125, height * .84, .1], accent)
    metal(block, [width * .502, y, sign * depth * .37], [.44, height, .52], '#4b6079')
    light(block, [width * .51 + .24, y, sign * depth * .38], [.1, height * .84, .125], accent)
  }
}

const accents = ['#56e6ff', '#6f9eff', '#8c7cff', '#ef64bb', '#4fb7ff', '#e1c391', '#f378b8', '#58c6d4']

function backgroundBuilding(block: Block, maximum: number, distant = false) {
  const style = Math.floor(random() * 4)
  const accent = accents[Math.floor(random() * accents.length)]
  const width = 9 + random() * 11
  const depth = 11 + random() * 8.5
  const rise = 16 + random() ** 1.3 * maximum
  const base = 2 + random() * 5
  if (!distant) shaft(block, .28, base, width + 3, depth + 3, accent, { color: '#1b2b40' })
  let top = distant ? 0 : base
  const middle = rise * (style === 1 ? .72 : .53)
  shaft(block, top, middle, width, depth, accent, { obstacle: !distant, color: distant ? '#14263e' : '#21364f' })
  if (!distant && style !== 1) fins(block, width, depth, top + middle * .54, middle * .83, accent)
  top += middle
  if (style !== 1) {
    const second = rise * .32
    const upper = {
      ...block,
      x: block.x + (style === 3 ? width * .15 : 0),
      z: block.z + (style === 2 ? depth * .12 : 0),
    }
    shaft(upper, top, second, width * (style === 2 ? .59 : .78), depth * .75, accent, { obstacle: !distant })
    top += second
    if (style === 0) {
      shaft(block, top, rise * .13, width * .49, depth * .53, accent, { obstacle: !distant })
      top += rise * .13
    }
    if (style === 3 && !distant) {
      metal(block, [-width * .38, top + 3.5, -depth * .24], [1.3, 7, depth * .29], '#3f5571')
      light(block, [-width * .39, top + 6.8, -depth * .24], [1.35, .22, depth * .29], accent)
    }
  }
  if (!distant) {
    rooftop(block, top, width * .62, depth * .62, accent)
    light(block, [0, 2, depth / 2 + 2], [width * .22, 1.5, .13], accent)
  }
}

function districtBuildings(block: Block, district: District) {
  const { x, z, chunk } = block
  const accent = district.color
  const at = (dx: number, dz: number): Block => ({ chunk, x: x + dx, z: z + dz })
  const build = (bottom: number, height: number, w: number, d: number, options?: Parameters<typeof shaft>[6]) =>
    shaft(block, bottom, height, w, d, accent, options)

  part(chunk, 'tower', [x, .36, z], [54, .7, 54], '#263447')
  for (const edge of [-1, 1]) {
    light(block, [edge * 26.5, .733, -3], [.23, .045, 44], accent)
    light(block, [edge * 6.7, .74, 20], [.18, .05, 12], accent)
    metal(block, [edge * 8, 1.6, 23], [1.3, 2.4, 1.3], '#37516c')
    light(block, [edge * 8, 2.83, 23], [1.36, .16, 1.36], accent)
  }

  switch (district.id) {
    case 'nexus':
      build(.7, 8, 40, 34)
      build(8.7, 16, 33, 30)
      build(24.7, 23, 24, 22)
      build(47.7, 12, 16, 17)
      build(59.7, 3, 20, 20, { glass: false })
      fins(block, 33, 30, 16, 15, accent)
      fins(block, 24, 22, 35.4, 21, accent)
      for (const side of [-1, 1]) {
        shaft(at(side * 17, -3), .7, 21, 7.3, 20, accent)
        metal(block, [side * 7.8, 57, -4], [1.25, 12, 1.25], '#506d82')
        light(block, [side * 7.8, 62.5, -4], [1.33, .34, 1.33], accent)
      }
      break
    case 'quantum':
      build(.7, 5, 43, 39)
      build(5.7, 6, 36, 32)
      build(11.7, 4, 28, 24)
      for (const side of [-1, 1]) {
        shaft(at(side * 17, -10), 5, 18, 4.4, 7.5, accent)
        light(block, [side * 18, 23.3, -10], [4.8, .28, 5.8], accent)
      }
      build(15.7, 3, 11, 11, { glass: false, color: '#4c3c75' })
      break
    case 'roboforge':
      build(.7, 3, 44, 38)
      shaft(at(0, -4), 3.7, 17, 38, 27, accent, { color: '#553d38' })
      shaft(at(0, -5), 20.7, 6, 26, 20, accent, { color: '#483642' })
      for (const side of [-1, 1]) {
        shaft(at(side * 14, -13), 13, 15 + random() * 7, 5, 5, accent, { glass: false, color: '#68514b' })
        shaft(at(side * 19, 10), 3.7, 8, 6, 16, accent, { color: '#453744' })
        light(block, [side * 15, 5, 18], [6, .15, .21], accent)
      }
      metal(block, [0, 3.9, 15.5], [28, .6, 6], '#505164')
      break
    case 'green':
      build(.7, 6, 43, 37)
      build(6.7, 11, 34, 29)
      build(17.7, 14, 26, 21)
      build(31.7, 12, 18, 17)
      build(43.7, 5, 11, 12)
      for (const [edge, level, depth] of [[19, 6.7, 16], [15, 17.7, 12.6], [11.6, 31.7, 9.1], [7.9, 43.7, 6.9]]) {
        for (const side of [-1, 1]) {
          for (const offset of [-.65, 0, .65]) tree(block, side * edge, offset * depth, 2.1, '#437d54', level)
          metal(block, [side * edge, level + .23, 0], [1.85, .47, depth * 1.9], '#486551')
        }
        part(chunk, 'plant', [x, level + .28, z + depth], [edge * 1.88, .53, 1.25], '#75b667')
      }
      break
    case 'neuralink':
      build(.7, 5, 44, 32)
      for (const side of [-1, 1]) {
        const wing = at(side * 12, -4)
        shaft(wing, 5.7, 25, 10, 15, accent, { color: '#3d2947' })
        shaft(wing, 30.7, 11, 8, 12, accent, { color: '#402a4b' })
        shaft(wing, 41.7, 6, 5.5, 8, accent)
        fins(wing, 10, 15, 19, 21, accent)
      }
      metal(block, [0, 34, -4], [23, 2.2, 9], '#603958')
      light(block, [0, 34.65, .51], [22, .23, .12], accent)
      break
    case 'skyport':
      build(.7, 5, 46, 42)
      shaft(at(0, -7), 5.7, 10, 43, 24, accent, { color: '#254569' })
      shaft(at(0, -7), 15.7, 5, 34, 23, accent, { color: '#425b7d' })
      shaft(at(-15, -13), 20.7, 10, 6, 6, accent)
      shaft(at(-15, -13), 30.7, 3, 13, 12, accent, { color: '#63809f' })
      for (const side of [-1, 1]) {
        metal(block, [side * 17, 11, 9], [9, 1.5, 25], '#344a73')
        light(block, [side * 21.6, 11.2, 9], [.14, .21, 23], accent)
      }
      break
    case 'shield':
      build(.7, 8, 44, 38, { color: '#3b3249' })
      build(8.7, 13, 35, 30, { color: '#3f2941' })
      build(21.7, 13, 24, 23, { color: '#463047' })
      build(34.7, 6, 16, 16)
      for (const side of [-1, 1]) {
        shaft(at(side * 17, 12), .7, 19, 8, 9, accent, { color: '#422b42' })
        light(block, [side * 16.9, 13.7, 16.58], [.36, 11.5, .18], accent)
      }
      fins(block, 24, 23, 28, 12, accent)
      break
    case 'orbital':
      build(.7, 6, 44, 40)
      shaft(at(10, -8), 6.7, 25, 13, 12, accent, { color: '#465674' })
      shaft(at(10, -8), 31.7, 26, 7.2, 7.2, accent, { color: '#506786' })
      shaft(at(10, -8), 57.7, 9, 4.5, 4.5, accent, { glass: false, color: '#8b9cb9' })
      for (const level of [16, 26, 37, 49, 59]) {
        metal(block, [5, level, -7], [12, 1, 4], '#586f8f')
        light(block, [4.9, level + .1, -4.9], [11.8, .16, .2], accent)
      }
      break
  }

  const faceWidth = district.id === 'orbital' ? 10 : 8
  metal(block, [0, 2.05, 19.8], [faceWidth + 1.2, 3.8, .7], '#1e344b')
  light(block, [0, 3.82, 20.2], [faceWidth, .13, .15], accent)
  for (const side of [-1, 1]) {
    light(block, [side * faceWidth / 2, 2.05, 20.2], [.13, 3.6, .15], accent)
    tree(block, side * 22, 18, 3.4, district.id === 'green' ? '#468e62' : '#5c426b')
  }
}

const streets = newChunk('streets')
const whole = { chunk: streets, x: 0, z: 0 }
part(streets, 'road', [0, -.21, 0], [cityBoundary * 2 + 32, .4, cityBoundary * 2 + 32], '#0d172b')

for (const street of roadCoordinates) {
  const arterial = Math.abs(street) === 39
  const color = arterial ? '#46a8ca' : '#366989'
  part(streets, 'road', [street, .018, 0], [roadWidth, .065, 426], '#1b2d42')
  part(streets, 'road', [0, .022, street], [426, .066, roadWidth], '#1c3046')
  for (const offset of [-roadWidth / 2 + .19, roadWidth / 2 - .19]) {
    light(whole, [street + offset, .09, 0], [.13, .045, 426], color)
    light(whole, [0, .097, street + offset], [426, .045, .13], color)
  }
  for (let mark = -204; mark <= 205; mark += 8) {
    if (roadCoordinates.some(road => Math.abs(mark - road) < roadWidth * .63)) continue
    metal(whole, [street, .073, mark], [.12, .023, 3.2], '#8098a4')
    metal(whole, [mark, .078, street], [3.2, .023, .12], '#748da3')
  }
}

for (const intersectionX of [-39, 39]) {
  for (const intersectionZ of [-117, -39, 39, 117]) {
    for (let index = -4; index <= 4; index++) {
      metal(whole, [intersectionX + index * 1.3, .1, intersectionZ + 7.6], [.6, .022, 2.5], '#8199ad')
      metal(whole, [intersectionX - 7.6, .1, intersectionZ + index * 1.3], [2.5, .022, .6], '#8199ad')
    }
    for (const side of [-1, 1]) {
      metal(whole, [intersectionX + side * 8, 2.1, intersectionZ + 8], [.13, 4.15, .13], '#4a6381')
      metal(whole, [intersectionX + side * 8, 4.12, intersectionZ + 8], [.5, .73, .56], '#1c3044')
      light(whole, [intersectionX + side * 8, 4.23, intersectionZ + 8.31], [.23, .24, .1], side > 0 ? '#41ff9e' : '#ffbc56')
    }
  }
}

const chunks = new Map<string, CityChunk>()
for (const [xi, x] of blockCoordinates.entries()) {
  for (const [zi, z] of blockCoordinates.entries()) {
    if (!x && !z) continue
    const key = `block-${Math.floor(xi / 2)}-${Math.floor(zi / 2)}`
    let chunk = chunks.get(key)
    if (!chunk) {
      chunk = newChunk(key)
      chunks.set(key, chunk)
    }
    const block: Block = { chunk, x, z }
    part(chunk, 'tower', [x, .12, z], [61.5, .35, 61.5], '#172639')
    const district = districts.find(item => item.position[0] === x && item.position[1] === z)
    if (district) districtBuildings(block, district)
    else {
      for (const dx of [-16, 16]) {
        for (const dz of [-15, 15]) {
          backgroundBuilding({ chunk, x: x + dx + (random() - .5) * 3.5, z: z + dz + (random() - .5) * 3.5 }, 75)
        }
      }
    }
    for (const offset of [-24, 0, 24]) {
      for (const side of [-1, 1]) {
        metal(block, [offset, 2.05, side * 29], [.16, 4.15, .16], '#4b6682')
        metal(block, [offset, 4.12, side * 29], [1.8, .22, .64], '#57718b')
        light(block, [offset, 4.0, side * 29], [1.65, .09, .53], '#acdbff')
      }
    }
  }
}

for (const side of [-1, 1]) {
  const edge = newChunk(`skyline-${side}`)
  for (let i = -10; i <= 10; i++) {
    for (const row of [0, 1]) {
      const a = i * 29 + (random() - .5) * 15
      const b = side * (251 + row * 38 + random() * 18)
      backgroundBuilding({ chunk: edge, x: a, z: b }, 53 + row * 20, true)
      backgroundBuilding({ chunk: edge, x: b, z: a }, 51 + row * 23, true)
    }
  }
}

const guideway = newChunk('elevated-transit')
const guide = { chunk: guideway, x: 0, z: 0 }
for (const center of [-119.8, 119.8]) {
  const length = 409
  metal(guide, [center, 10.2, 0], [6.4, .64, length], '#4d627a')
  metal(guide, [0, 13, center], [length, .69, 6.1], '#455e76')
  for (const sign of [-1, 1]) {
    light(guide, [center + sign * 3.18, 10.49, 0], [.16, .13, length], sign === 1 ? '#4bdfff' : '#6884ff')
    light(guide, [0, 13.39, center + sign * 3.05], [length, .14, .17], '#72a7ff')
  }
  for (let offset = -181; offset < 190; offset += 32) {
    metal(guide, [center + .95, 5.1, offset], [1, 10.2, 1], '#324a64')
    metal(guide, [offset, 6.45, center - 1.2], [1, 12.9, 1], '#324a64')
    addObstacle(center + .95, offset, 1, 1, 0, 10.2)
    addObstacle(offset, center - 1.2, 1, 1, 0, 12.9)
  }
  addObstacle(center, 0, 6.4, length, 9.88, .64)
  addObstacle(0, center, length, 6.1, 12.65, .69)
}

const plaza = newChunk('central-plaza')
const center: Block = { chunk: plaza, x: 0, z: 0 }
for (const side of [-1, 1]) {
  for (let offset = -24; offset <= 26; offset += 12) {
    for (const flip of [false, true]) {
      const x = flip ? side * 31 : offset
      const z = flip ? offset : side * 31
      const color = (offset % 3 === 0) ? '#8867a1' : '#49777e'
      metal(center, [x, .35, z], [4.0, .56, 3.7], '#53617b')
      metal(center, [x, .56, z], [3.5, .18, 3.25], '#1b344a')
      tree(center, x, z, 3.45 + random() * 1.7, color, .58)
      light(center, [x, .6, z + 1.85], [3.64, .14, .11], '#73b7db')
    }
  }
}
for (const side of [-1, 1]) {
  light(center, [side * 3.4, .15, 31.4], [.13, .055, 15], '#53dcf6')
  light(center, [side * 3.4, .15, -31.4], [.13, .055, 15], '#53dcf6')
  light(center, [31.4, .15, side * 3.4], [15, .055, .13], '#53dcf6')
  light(center, [-31.4, .15, side * 3.4], [15, .055, .13], '#53dcf6')
}
addObstacle(0, 0, 8.5, 8.5, 0, 22)

export const cityPlan = city

export function hitsObstacle(x: number, y: number, z: number, radius: number, obstacles = cityPlan.obstacles) {
  return obstacles.some(body =>
    y > body.low - radius && y < body.high + radius
      && Math.abs(x - body.x) < body.w * .5 + radius && Math.abs(z - body.z) < body.d * .5 + radius)
}

export function slideThroughCity(position: Vector, offset: Vector, flying: boolean): Vector {
  let [x, y, z] = position
  const radius = flying ? 1.15 : .68
  const steps = Math.max(1, Math.ceil(Math.max(...offset.map(Math.abs))))
  const [dx, dy, dz] = offset.map(axis => axis / steps)
  for (let step = 0; step < steps; step++) {
    const nextX = clamp(x + dx, -cityBoundary, cityBoundary)
    const nextZ = clamp(z + dz, -cityBoundary, cityBoundary)
    const nextY = flying ? clamp(y + dy, 3.6, 195) : y
    if (!hitsObstacle(nextX, y, z, radius)) x = nextX
    if (!hitsObstacle(x, y, nextZ, radius)) z = nextZ
    if (!hitsObstacle(x, nextY, z, radius)) y = nextY
  }
  return [x, y, z]
}
