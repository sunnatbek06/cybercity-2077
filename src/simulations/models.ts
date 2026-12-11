const radians = (degrees: number) => degrees / 180 * Math.PI
const sigmoid = (value: number) => 1 / (1 + Math.exp(-value))

export function neuralPrediction(load: number, temperature: number) {
  const a = load / 100
  const b = temperature / 100
  const heat = sigmoid(5 * b + 2 * a - 3.5)
  const demand = sigmoid(6 * a - b - 2.25)
  const probability = sigmoid(3.6 * heat + 2.8 * demand - 3.65)
  return { heat, demand, probability }
}

export function qubitProbabilities(theta: number, phase: number, basis: 'Z' | 'X') {
  const t = radians(theta)
  const p = radians(phase)
  const zero = basis === 'Z'
    ? Math.cos(t / 2) ** 2
    : (1 + Math.sin(t) * Math.cos(p)) / 2
  return { zero, one: 1 - zero }
}

export function armPose(shoulder: number, elbow: number, upper = 75, forearm = 58) {
  const a = radians(shoulder)
  const b = radians(shoulder + elbow)
  const joint = { x: upper * Math.cos(a), y: -upper * Math.sin(a) }
  const tip = { x: joint.x + forearm * Math.cos(b), y: joint.y - forearm * Math.sin(b) }
  return { joint, tip }
}

export interface ArmAngles {
  shoulder: number
  elbow: number
}

export const roboforgeArm = {
  upper: 59,
  forearm: 48,
  target: { x: 81, y: -50 },
  radius: 13,
  initialAngles: { shoulder: 65, elbow: -95 },
} as const

export function roboforgePose({ shoulder, elbow }: ArmAngles) {
  const pose = armPose(shoulder, elbow, roboforgeArm.upper, roboforgeArm.forearm)
  const distance = Math.hypot(pose.tip.x - roboforgeArm.target.x, pose.tip.y - roboforgeArm.target.y)
  return { ...pose, distance, reached: distance <= roboforgeArm.radius }
}

export function gridOutput(sun: number, wind: number) {
  const solar = 70 * sun / 100
  const turbine = wind < 3 || wind >= 25 ? 0 : 90 * Math.min(1, (wind / 12) ** 3)
  const total = solar + turbine
  const demand = 120
  return { solar, turbine, total, demand, balance: total - demand }
}

export function trafficFlow(density: number) {
  const normalized = density / 100
  const speed = 62 * (1 - normalized ** 1.6) + 3
  return { speed, flow: speed * normalized, vehicles: Math.max(1, Math.round(normalized * 16)) }
}

const basicSamples = new Set(['password', 'password123', 'qwerty', 'letmein', 'cybercity2077', '12345678', '123456789', 'welcome123'])

export function passwordFeedback(value: string) {
  const length = [...value].length
  if (!length) return { level: 0, label: 'Awaiting sample', hint: 'Type a made-up password to compare length and common patterns.' }
  if (basicSamples.has(value.toLowerCase()) || /^(.)\1+$/u.test(value) || /^[a-z]+\d{1,4}[!?.]?$/i.test(value)) {
    return { level: 1, label: 'Easy to guess', hint: 'Avoid common words with a short number suffix and repeated characters.' }
  }
  if (length < 12) return { level: 1, label: 'Too short', hint: 'Try a longer unique password or a passphrase with several unrelated words.' }
  if (length < 16) return { level: 2, label: 'Longer is better', hint: 'Try a longer sample. For real accounts, avoid reuse and use a password manager or passkey.' }
  return { level: 3, label: 'Long sample', hint: 'Length helps. A real service should also screen known passwords and offer stronger sign-in methods.' }
}

export function orbitAt(altitudeKm: number) {
  const radius = 6371 + altitudeKm
  const mu = 398600.4418
  return {
    speed: Math.sqrt(mu / radius),
    periodMinute: 2 * Math.PI * Math.sqrt(radius ** 3 / mu) / 60,
  }
}
