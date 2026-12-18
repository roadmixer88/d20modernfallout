// Future PDF p. 74. This is the PL 7 weapon gadget, separate from conventional silencers.
export function soundSuppressor({ designation, approved, ranged, purchase, listen }) {
  if (!designation?.trim() || approved !== true || ranged !== true) return null
  function adjusted(value, bonus) {
    if (String(value).trim() === '' || !Number.isSafeInteger(Number(value))) return null
    const dc = Number(value) + bonus
    return Number.isSafeInteger(dc) ? dc : null
  }
  return { purchase: adjusted(purchase, 3), firing: adjusted(listen, 10) }
}
