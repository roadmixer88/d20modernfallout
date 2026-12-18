// Core PDF p. 151. Apply any save before this check. FALLOUT-22
// applies the campaign exception to the Salvage Cutter only.
export const damageTypes = ['Ordinary', 'Acid', 'Sonic', 'Electricity', 'Fire', 'Cold', 'Nonlethal', 'Salvage Cutter', 'T45LE']

export function objectHit({ maximum, current, hardness, dc, type, amount }) {
  if (![maximum, current, hardness, amount].every(n => Number.isSafeInteger(n) && n >= 0) ||
    !maximum || current > maximum || !damageTypes.includes(type) ||
    (dc != null && !(Number.isSafeInteger(dc) && dc > 0))) return
  const divisor = type === 'Cold' ? 4 : ['Electricity', 'Fire'].includes(type) ? 2 : 1
  const adjusted = type === 'Nonlethal' ? 0 : Math.floor(amount / divisor)
  const effective = Math.max(0, hardness - (type === 'Salvage Cutter' ? 10 : 0))
  const damage = Math.max(0, adjusted - effective)
  const remaining = Math.max(0, current - damage)
  return { adjusted, effective, damage, remaining,
    breakDC: dc == null ? null : dc - (remaining <= maximum / 2 ? 2 : 0) }
}
