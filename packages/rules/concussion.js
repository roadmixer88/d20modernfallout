// Future pp. 73–74. Use damage dealt after the target's reductions.
export function concussion(damage) {
  if (!Number.isSafeInteger(damage) || damage < 0) return
  return { push: 5 * Math.floor(damage / 5), fortitude: damage }
}

// Core p. 215, Future pp. 82–83, FUTURE-54, FUTURE-101. Gravity changes the die.
// Tumble shortens the effective fall before computing both dice and DC.
export function collision(feet, push, gravity, tumble, roll) {
  const sides = { Low: 4, Normal: 6, High: 8 }[gravity]
  if (!Number.isFinite(feet) || feet < 0 || feet > push || !Number.isInteger(sides)) return
  const increments = Math.max(0, Math.floor(feet / 10) - Number(tumble))
  const count = Math.min(20, increments)
  const max = count * sides
  const half = Number.isInteger(roll) && roll >= count && roll <= max ? Math.floor(roll / 2) : null
  return { dice: count + 'd' + sides, count, max, reflex: 10 + increments, half }
}

// FUTURE-100. Split the rolled total before either resistance.
export function rodDamage(total) {
  return { bludgeoning: Math.ceil(total / 2), concussion: Math.floor(total / 2) }
}
