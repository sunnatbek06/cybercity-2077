import { Vector3 } from 'three'
import { cityBoundary, clamp, overviewTarget, roadCoordinates, streetPosition, streetTarget } from '../data/config'
import type { NavigationMode } from '../data/config'
import { districts } from '../data/districts'
import type { District } from '../data/districts'
import { hitsObstacle } from './plan'

export function districtNear({ x, z }: { x: number; z: number }) {
  return districts.find(district => Math.hypot(x - district.position[0], z - district.position[1]) <= 36)
}

function aboveObstacles(position: Vector3, radius: number) {
  while (hitsObstacle(position.x, position.y, position.z, radius)) position.y += 8
  return position
}

export function districtView(district: District) {
  const [x, z] = district.position
  const height = district.markerHeight
  const tall = height >= 60
  const lateral = tall ? 37 : 29
  return {
    target: new Vector3(x, height * (tall ? .51 : .43), z),
    position: aboveObstacles(new Vector3(
      x + (x > 0 ? -lateral : lateral),
      Math.max(28, height * .71),
      z + (tall ? 75 : z > 25 ? 57 : 49),
    ), 2.2),
  }
}

function entrancePosition(district: District) {
  return new Vector3(district.entrance[0], streetPosition[1], district.entrance[1])
}

function walkablePosition(anchor: Vector3, district: District | undefined, fromOverview: boolean) {
  if (fromOverview && district) return entrancePosition(district)

  const x = clamp(anchor.x, -cityBoundary, cityBoundary)
  const z = clamp(anchor.z, -cityBoundary, cityBoundary)
  const y = streetPosition[1]
  if (!hitsObstacle(x, y, z, .68)) return new Vector3(x, y, z)
  if (district) return entrancePosition(district)

  // If there's a building beneath the camera, use the closest open road centerline.
  let nearest = new Vector3(...streetPosition)
  let distance = Math.hypot(x - nearest.x, z - nearest.z)
  for (const road of roadCoordinates) {
    for (const [roadX, roadZ] of [[road, z], [x, road]]) {
      const offset = Math.hypot(x - roadX, z - roadZ)
      if (offset < distance && !hitsObstacle(roadX, y, roadZ, .68)) {
        nearest = new Vector3(roadX, y, roadZ)
        distance = offset
      }
    }
  }
  return nearest
}

export function handoffView(
  mode: NavigationMode, previousMode: NavigationMode, position: Vector3, direction: Vector3, orbitTarget: Vector3,
) {
  const fromOverview = previousMode === 'overview'
  const anchor = fromOverview ? orbitTarget : position
  const district = districtNear(anchor)
  const heading = direction.clone().setY(0).normalize()

  if (mode === 'overview') {
    if (district) return districtView(district)
    const target = new Vector3(clamp(anchor.x, -cityBoundary, cityBoundary), 8, clamp(anchor.z, -cityBoundary, cityBoundary))
    const view = target.clone().addScaledVector(heading, -57)
    view.y = 54
    return { position: aboveObstacles(view, 2.2), target }
  }

  if (mode === 'street' && fromOverview && anchor.x === overviewTarget[0] && anchor.z === overviewTarget[2]) {
    return { position: new Vector3(...streetPosition), target: new Vector3(...streetTarget) }
  }

  const next = walkablePosition(anchor, district, fromOverview)
  if (mode === 'drone') {
    next.y = fromOverview ? clamp(position.y * .75, 26, 75) : 24
    aboveObstacles(next, 1.15)
  }
  const landedAtEntrance = district && (next.x !== anchor.x || next.z !== anchor.z)
  const target = district && (fromOverview || landedAtEntrance)
    ? new Vector3(district.position[0], mode === 'street' ? 6 : district.markerHeight * .5, district.position[1])
    : next.clone().addScaledVector(heading.setY(clamp(direction.y, -.22, .22)), 30)
  return { position: next, target }
}
