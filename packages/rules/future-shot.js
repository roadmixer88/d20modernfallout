import { checkModifier } from './dice.js'

// Future pp. 73–74. Adjust only the armor component included in Defense.
export function plasmaTarget(target, armor) {
  const defense = checkModifier(target)
  const bonus = checkModifier(armor)
  if (defense == null || defense < 0 || bonus == null || bonus < 0) return
  const reduction = Math.min(2, Math.max(0, bonus - 1))
  return { defense: defense - reduction, armor: bonus - reduction }
}

// FUTURE-98. Split the final rolled total before applying target protections.
export function plasmaDamage(total) {
  return { ballistic: Math.ceil(total / 2), fire: Math.floor(total / 2) }
}
