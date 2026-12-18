// Core PDF pp. 134–135, Fallout p. 15, FALLOUT-03. Entries without a
// count participate in awareness but need a roll before taking a turn.
export function initiativeOrder(entries) {
  const active = entries.filter(row => !row.excluded)
  const surprise = active.some(row => row.unaware) && active.some(row => !row.unaware)
  const pending = active.filter(row => !Number.isSafeInteger(row.count))
  const groups = new Map()
  for (const row of active) {
    if (!Number.isSafeInteger(row.count)) continue
    const key = Number(!!row.bruiser) + '/' + row.count
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  }
  const ordered = [...groups.values()].sort(([a], [b]) =>
    Number(!!a.bruiser) - Number(!!b.bruiser) || b.count - a.count)
  const turns = ordered.flatMap(group => {
    // A legacy save can lack the original modifier. Do not treat it as zero.
    const unknown = group.some(row => !Number.isSafeInteger(row.modifier))
    if (!unknown) group.sort((a, b) => b.modifier - a.modifier)
    return group.map((row, index) => {
      const tied = [group[index - 1], group[index + 1]].some(other =>
        other && (unknown || other.modifier === row.modifier))
      return { ...row, tie: tied ? (unknown ? 'Compare original modifiers' : 'Reroll tie') : null }
    })
  })
  return { surprise, pending, turns }
}
