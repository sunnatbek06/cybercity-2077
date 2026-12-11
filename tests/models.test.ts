import { describe, expect, it } from 'vitest'
import { armPose, gridOutput, neuralPrediction, orbitAt, passwordFeedback, qubitProbabilities, trafficFlow } from '../src/simulations/models'

describe('educational models', () => {
  it('uses deterministic calibrated input ranges in the neural example', () => {
    const cool = neuralPrediction(10, 5)
    const hot = neuralPrediction(90, 95)
    expect(cool).toEqual(neuralPrediction(10, 5))
    expect(cool.probability).toBeLessThan(.3)
    expect(hot.probability).toBeGreaterThan(.8)
  })

  it('uses squared amplitudes in Z and preserves a measurable phase difference in X', () => {
    expect(qubitProbabilities(0, 35, 'Z')).toEqual({ zero: 1, one: 0 })
    expect(qubitProbabilities(90, 180, 'Z').zero).toBeCloseTo(.5)
    expect(qubitProbabilities(90, 0, 'X').zero).toBeCloseTo(1)
    expect(qubitProbabilities(90, 180, 'X').zero).toBeCloseTo(0)
  })

  it('computes relative joint angles with fixed link lengths', () => {
    expect(armPose(0, 0).tip.x).toBe(133)
    expect(armPose(90, -90).tip.x).toBeCloseTo(58)
    expect(armPose(90, -90).tip.y).toBeCloseTo(-75)
  })

  it('handles cut-in, rated power, and storm cut-out speeds', () => {
    expect(gridOutput(0, 2).total).toBe(0)
    expect(gridOutput(100, 12).balance).toBe(40)
    expect(gridOutput(50, 25).total).toBe(35)
  })

  it('slows vehicles as the toy transit system fills', () => {
    expect(trafficFlow(90).speed).toBeLessThan(trafficFlow(25).speed)
    expect(trafficFlow(90).vehicles).toBeGreaterThan(trafficFlow(25).vehicles)
  })

  it('identifies a common weak sample and distinguishes a long sample', () => {
    expect(passwordFeedback('Password123').level).toBe(1)
    expect(passwordFeedback('aaaaaaaaaaaaaaaa').level).toBe(1)
    expect(passwordFeedback('violet mango ferry violin').level).toBe(3)
    expect(passwordFeedback('').level).toBe(0)
  })

  it('matches low Earth orbit and near-geosynchronous periods', () => {
    expect(orbitAt(400).periodMinute).toBeCloseTo(92.4, 0)
    expect(orbitAt(35786).periodMinute).toBeCloseTo(1435.6, 0)
    expect(orbitAt(35786).speed).toBeLessThan(orbitAt(400).speed)
  })
})
