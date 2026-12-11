import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { cityBoundary, streetPosition } from '../src/data/config'
import { districts } from '../src/data/districts'
import { achievements, decodeProgress, explorationPercent, knowledgePoints } from '../src/lib/progress'
import { decodeSettings, defaultSettings } from '../src/lib/settings'
import { cityPlan, hitsObstacle, slideThroughCity } from '../src/city/plan'
import { districtView, handoffView } from '../src/city/cameraViews'

describe('city layout and movement', () => {
  it('has eight uniquely located districts and clear entrances', () => {
    expect(districts).toHaveLength(8)
    expect(new Set(districts.map(district => district.position.join('/'))).size).toBe(8)
    for (const district of districts) {
      const [x, z] = district.entrance
      expect(hitsObstacle(x, 2.3, z, .68), district.name).toBe(false)
    }
  })

  it('blocks buildings and lets the player slide along an unobstructed axis', () => {
    expect(cityPlan.obstacles.length).toBeGreaterThan(100)
    const position: [number, number, number] = [80, 2.3, 105]
    const result = slideThroughCity(position, [1, 0, -14], false)
    expect(result[0]).toBeCloseTo(81)
    expect(result[1]).toBe(2.3)
    expect(result[2]).toBeGreaterThan(98.67)
    expect(result[2]).toBeLessThan(105)
    expect(hitsObstacle(...streetPosition, .68)).toBe(false)
  })

  it('does not skip a ground-level barrier during a long move', () => {
    const result = slideThroughCity([0, 2.3, 12], [0, 0, -24], false)
    expect(result[2]).toBeGreaterThan(4.25)
  })

  it('bounds movement and keeps a drone above the ground', () => {
    expect(slideThroughCity([cityBoundary - 1, 24, 224], [10, -40, 12], true))
      .toEqual([cityBoundary, 3.6, cityBoundary])
  })

  it('finds an open landing near each landmark when switching from above', () => {
    const direction = new Vector3(0, -.2, -1).normalize()
    for (const district of districts) {
      const view = districtView(district)
      const street = handoffView('street', 'overview', view.position, direction, view.target)
      expect([street.position.x, street.position.z], district.name).toEqual(district.entrance)
      const drone = handoffView('drone', 'street', street.position, direction, view.target)
      expect([drone.position.x, drone.position.z], district.name).toEqual(district.entrance)
      expect(hitsObstacle(drone.position.x, drone.position.y, drone.position.z, 1.15), district.name).toBe(false)

      const above = new Vector3(district.position[0], 100, district.position[1])
      const landing = handoffView('street', 'drone', above, direction, view.target)
      expect(hitsObstacle(landing.position.x, landing.position.y, landing.position.z, .68), district.name).toBe(false)
      expect(landing.position.distanceTo(new Vector3(above.x, streetPosition[1], above.z)), district.name).toBeLessThan(30)
    }
  })
})

describe('local persistence', () => {
  it('discards corrupt values and removes duplicate or unknown districts', () => {
    const progress = decodeProgress({ visited: ['nexus', 'nexus', 'unknown'], completed: ['green', 5], drone: true })
    expect(progress).toEqual({ visited: ['nexus', 'green'], completed: ['green'], drone: true })
    expect(explorationPercent(progress)).toBe(25)
    expect(knowledgePoints(progress)).toBe(350)
    expect(achievements.filter(item => item.earned(progress)).map(item => item.id)).toEqual(['first', 'green', 'drone'])
    expect(decodeProgress(42)).toEqual({ visited: [], completed: [], drone: false })
  })

  it('uses defaults for missing values and checks persisted setting ranges', () => {
    expect(decodeSettings(undefined)).toEqual(defaultSettings)
    expect(decodeSettings({ weather: 'rain', graphics: 'invalid', master: -5, ambient: NaN, flightSpeed: 45 }))
      .toMatchObject({ weather: 'rain', graphics: 'auto', master: 0, ambient: defaultSettings.ambient, flightSpeed: 2 })
  })
})
