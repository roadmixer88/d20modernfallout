// Past p. 35, PAST-01. Future's Ruins Explorer is a different class.
export function canTrailblaze(character) {
  return character.classes?.some(row => row.levels >= 2 &&
    (row.id ? row.id === 'past.class.explorer' : row.name === 'Expedition Explorer'))
}

export function trailblazing(hours, total, failed = false) {
  if (!Number.isFinite(hours) || hours <= 0 || !Number.isFinite(total)) return
  const reduction = failed || total < 15 ? 0 : total < 25 ? 25 : 50
  return { reduction, hours: hours * (1 - reduction / 100) }
}
