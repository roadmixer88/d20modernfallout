// Fallout d20 Rules pp. 43–44. Campaign names change, saved IDs and usage keys do not.
export const deathclawPaths = [
  { id: 'fallout.class.den-mother', name: 'Den Leader', original: 'Den Mother', skills: ['Diplomacy', 'Intimidate'] },
  { id: 'fallout.class.alpha-male', name: 'Pack Alpha', original: 'Alpha Male', skills: ['Move Silently', 'Spot'] },
]

export function deathclawPath({ id, name }) {
  return deathclawPaths.find(path => id ? path.id === id : [path.original, path.name].includes(name))
}

export function campaignClass(record) {
  const path = deathclawPath(record)
  if (!path) return record
  const other = deathclawPaths.find(item => item !== path)
  return { ...record, name: path.name,
    printedPrerequisites: 'Deathclaw, BAB +4, 6 ranks each in ' + path.skills.join(' and ') +
      '. Choosing this path rules out ' + other.name + '.' }
}
