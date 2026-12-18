import { exposureAfterFeats, radiationDegrees } from './feat-actions.js'

export { radiationDegrees }

// Core PDF pp. 395–396, Fallout pp. 46–47 and Future pp. 81–82.
// FUTURE-56 keeps the shared Core entries and fills the moderate source gap.
const limits = [1, 10, 100, 600, 14400]
const durations = ['1 round', '1 minute', '10 minutes', '1 hour', '1 day']
const exposure = {
  area: {
    light: [1, 1, 1, 1, 1],
    moderate: [1, 1, 2, 2, 2],
    high: [2, 2, 3, 3, 3],
    severe: [3, 3, 4, 4, 5],
  },
  source: {
    light: [1, 1, 2, 2, 2],
    moderate: [2, 2, 3, 3, 3],
    high: [3, 3, 4, 4, 5],
    severe: [3, 4, 5, 5, 5],
  },
}
const futureDifferences = {
  area: { light: { 4: 2 }, moderate: { 4: 3 }, high: { 4: 4 } },
  source: { high: { 4: 4 }, severe: { 0: 4 } },
}

// Future Table 4-2. A mild infection incubates for a fixed day.
const sickness = {
  Mild: [null, '1d4', -2],
  Low: ['4d6', '1d6', -2],
  Moderate: ['3d6', '1d6', -1],
  High: ['2d6', '1d6', 0],
  Severe: ['1d6', '2d6', 0],
}

// Supply the total rounds within 24 hours and only qualifying total cover hardness.
export function radiationExposure(character, {
  kind = 'area', intensity = 'light', rounds = 1, hardness = 0, degree = 'Low', existing = 'None',
} = {}) {
  if (!radiationDegrees.includes(existing)) return
  let duration = null, core = null, future = null
  let base, covered
  if (kind === 'direct' || kind === 'beam') {
    base = covered = kind === 'beam' ? 'Low' : degree
    if (!radiationDegrees.includes(base)) return
  } else {
    if (kind !== 'area' && kind !== 'source') return
    if (kind === 'source' && intensity === 'mild') intensity = 'light'
    if (!Object.hasOwn(exposure[kind], intensity) ||
        !Number.isSafeInteger(rounds) || rounds < 0 || rounds > 14400 ||
        !Number.isSafeInteger(hardness) || hardness < 0) return
    const column = limits.findIndex(limit => rounds <= limit)
    duration = rounds ? durations[column] : null
    const rank = rounds ? exposure[kind][intensity][column] : 0
    base = radiationDegrees[rank]
    covered = radiationDegrees[Math.max(0, rank - Math.floor(hardness / 10))]
    core = kind === 'source' && intensity === 'moderate' ? null : base
    future = rounds ? radiationDegrees[futureDifferences[kind][intensity]?.[column] ?? rank] : 'None'
  }

  const result = exposureAfterFeats(character, covered)
  // Future Tech p. 76, FUTURE-69. The beam's fixed DC is separate from severity.
  if (kind === 'beam' && !result.immune) result.dc = 18
  // Fallout p. 30, FALLOUT-29. Preserve exposure for buildup even when damage is ignored.
  const glowing = character.classes?.find(c => c.name === 'Glowing One')?.levels ?? 0
  const ignoreDamage = (result.degree === 'High' && glowing >= 1) || (result.degree === 'Severe' && glowing >= 4)
  const worsens = !result.immune && radiationDegrees.indexOf(result.degree) > radiationDegrees.indexOf(existing)
  const [hours, dice, modifier] = sickness[result.degree] ?? []
  return {
    ...result, base, covered, duration, core, future, ignoreDamage, worsens,
    directDamage: kind === 'beam' ? '5d6' : null,
    incubation: hours ? hours + ' hours' : dice ? '1 day' : null,
    incubationSpec: hours ? { dice: hours, modifier: 0 } : null,
    damage: dice ? dice + (modifier ? '−' + Math.abs(modifier) : '') : null,
    damageSpec: dice ? { dice, modifier, minimum: 0 } : null,
  }
}

// Apocalypse pp. 14–15. Residual zones and the initial flash use different tables.
export const eras = ['Aftermath', 'Generation 0', 'Dark Ages', 'New World']
export const zones = ['Crater', 'Devastation', 'Destruction', 'Damage']
const residual = [
  ['severe', 'high', 'moderate', 'light'],
  ['moderate', 'light'],
  ['light'],
  [],
]
const flash = [null, 'severe', 'moderate', 'light']

// Fallout pp. 15–16, 80–82, 86, 90. Apply these presets to the exposed hero.
export const exposureTypes = {
  area: 'Area', source: 'Source', direct: 'Attack with known degree', beam: 'Radiation Beam',
  residual: 'Residual fallout', flash: 'Flash exposure',
  nearby: 'Within 10 feet of a Glowing One trait bearer',
  lowBite: 'Ordinary gecko, rad rat or mole rat bite',
  moderateBite: 'Centaur, floater, golden gecko or pig rat bite',
  irradiate: 'Irradiate',
}

export function exposurePreset(kind, zone, era, roll) {
  const index = zones.indexOf(zone)
  switch (kind) {
    case 'residual': {
      const intensity = residual[index]?.[eras.indexOf(era)]
      return intensity ? { kind: 'area', intensity } : { kind: 'direct', degree: 'None' }
    }
    case 'flash': return flash[index] ? { kind: 'source', rounds: 1, intensity: flash[index] } : null
    case 'nearby': return { kind: 'source', intensity: 'light' }
    case 'lowBite': return { kind: 'direct', degree: 'Low' }
    case 'moderateBite': return { kind: 'direct', degree: 'Moderate' }
    case 'irradiate': return Number.isInteger(roll) && roll >= 1 && roll <= 10
      ? { kind: 'direct', degree: radiationDegrees[Math.ceil(roll / 2)] } : null
    default: return { kind }
  }
}
