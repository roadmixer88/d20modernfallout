// Core PDF pp. 146–147, 227–229. Future pp. 75–77, 186.
// CORE-31 and FUTURE-39/40/84. Profiles must be granted separately.
export const sensors = ['Normal', 'Low-light vision', 'Darkvision', 'Blindsight', 'Scent', 'Class IX', 'Nerve Web']
export const lighting = ['Clear', 'Shadows (moderate darkness)', 'Near-total darkness', 'Total darkness']
export const camouflage = { None: 0, Light: 4, Medium: 6, Heavy: 10, Powered: 10 }

const integer = value => String(value ?? '').trim() && Number.isSafeInteger(Number(value)) ? Number(value) : null

export function observe(fields) {
  const { sense, light, wind, armor, sealed, quiet, located } = fields
  const robot = sense === 'Class IX' || sense === 'Nerve Web'
  const scent = robot || sense === 'Scent'
  const distance = integer(fields.distance)
  const range = robot ? 180 : integer(fields.range)
  const known = distance != null && distance >= 0
  const reach = known && range != null && range > 0 && distance <= range
  const blind = sense === 'Blindsight' && reach
  const dark = (robot || sense === 'Darkvision') && reach
  const low = sense === 'Low-light vision'
  const smell = wind === 'Upwind' ? 60 : wind === 'Downwind' ? 15 : 30
  const detected = scent && known && distance <= smell
  const pinpoint = detected && distance <= 5
  const darkness = dark || blind ? 0 : (low ? [0, 0, 20, 50] : [0, 20, 40, 50])[lighting.indexOf(light)]
  const chance = Math.max(darkness, Number(fields.other))
  const listen = integer(fields.listen)
  const dc = listen == null ? null : listen + (quiet ? 10 : 0)
  const hide = armor !== 'None' && sealed ? 10 : camouflage[armor]
  return { robot, scent, detected, smell, pinpoint, dark, blind, chance, hide,
    guess: chance === 50 && !located && !pinpoint && !blind,
    dc: Number.isSafeInteger(dc) ? dc : null }
}

// Core pp. 119–121, 214, CORE-31. Flashlight uses the directional beam.
export const lightSources = {
  Candle: [5, 12], Torch: [20, 2], 'Halogen lantern': [40, 24], Flashlight: [30, 6],
}

export function remainingLight(source, minutes) {
  const elapsed = integer(minutes)
  if (elapsed == null || elapsed < 0) return
  return Math.max(0, lightSources[source][1] * 60 - elapsed)
}
