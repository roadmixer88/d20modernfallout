// Core PDF pp. 38–39. Order records priority. Only a new pledge needs the
// ability check, so a later score loss never prevents abandoning an allegiance.
export function reviewAllegiances(text, scores, existing) {
  const names = [...new Set(text.split('\n').map(line => line.trim()).filter(Boolean))]
  const added = names.filter(name => !existing?.includes(name))
  if (names.length > 3) return { error: 'Choose at most three allegiances.' }
  if (existing && added.length > 1) return { error: 'You can pledge only one new allegiance per level.' }
  if (added.length && !(scores?.INT >= 3 && scores?.WIS >= 3)) {
    return { error: 'Pledging an allegiance requires Intelligence and Wisdom of at least 3.' }
  }
  return { names }
}
