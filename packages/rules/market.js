const whole = n => Number.isSafeInteger(n) && n >= 0

// Core PDF pp. 91–95. Grade 0 includes equipment already priced as mastercraft.
export function mastercraftPrice(base, grade) {
  if (!whole(base) || !whole(grade) || grade > 3) return
  const dc = base + 3 * grade
  if (whole(dc)) return dc
}

// Future PDF p. 6. A comparison does not authorize the item in 2277.
export function marketPrice(base, local, item, exception) {
  if (![base, local, item].every(whole)) return
  const gap = item - local
  const unchanged = exception === 'routine' || (gap < 0 && exception === 'antique')
  if (!unchanged && gap > 1) return { permission: true }
  const dc = base + (unchanged ? 0 : gap === 1 ? 5 : 2 * gap)
  if (Number.isSafeInteger(dc)) return { dc }
}

// Future Tech PDF p. 85. The GM supplies the party's agreed average.
export function robotCeiling(dc, average, die) {
  if (![dc, average, die].every(whole) || die < 1 || die > 20 || !whole(average + die)) return
  const total = average + die
  return { total, allowed: total >= dc }
}
