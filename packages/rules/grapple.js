// Core PDF pp. 153–155. This replaces ordinary attack size.
export const grappleSizes = ['Fine', 'Diminutive', 'Tiny', 'Small', 'Medium-size', 'Large', 'Huge', 'Gargantuan', 'Colossal']
export const grappleSize = index => (index - 4) * 4

export function grappleResult(mode, size, target, check, opponents) {
  if (mode === 'Ropes') {
    // Core PDF p. 61, CORE-06.
    if (!Number.isSafeInteger(opponents) || !Number.isSafeInteger(opponents + 10)) return 'Enter the binder’s Dexterity check.'
    return 'Escape Artist DC ' + (opponents + 10)
  }
  if (mode === 'Grab and hold' && target >= size + 2) return 'Grab allowed. Initial hold automatically fails.'
  if (!Number.isSafeInteger(check) || !opponents.length || !opponents.every(Number.isSafeInteger))
    return 'Enter whole final check totals, including size.'
  const best = Math.max(...opponents)
  if (check === best) return 'Tied check. Resolve the tie with the GM.'
  if (check < best) return 'Opposed check failed.'
  switch (mode) {
    case 'Escape grapple': return 'Escaped the grapple.'
    case 'Escape pin': return 'Pin broken. You are still grappling.'
    case 'Pin': return 'Opponent pinned for one round.'
    default: return 'Hold succeeds. Deal unarmed damage. Enter the square for free or release. Only other foes can react to this movement.'
  }
}
