import { languageSkills } from '../compendium/skills.js'

const key = name => name.trim().toLowerCase()

// Core PDF pp. 47, 71, 74. A rank buys one capability in one language.
export function languageTraining(rows, selections, known = []) {
  const existing = new Map(known.map(item => typeof item === 'string'
    ? [key(item), { spoken: true }] : [key(item.name), item]))
  const seen = new Set()
  let problem = ''
  for (const item of selections) {
    const name = key(item.name)
    const prior = existing.get(name)
    if (!name) problem = 'Enter a language name.'
    else if (seen.has(name)) problem = 'Use one row per language. Select both skills on the same row if needed.'
    else if (!item.spoken && !item.literate) problem = 'Choose speaking, reading and writing, or both.'
    else if (prior && ((item.spoken && prior.spoken !== false) || (item.literate && prior.literate))) {
      problem = 'You already know that skill for ' + item.name.trim() + '.'
    }
    seen.add(name)
  }
  const purchases = rows.map(row => {
    const ranks = selections.filter(item => item[row.mode]).length
    if (row.before + ranks > row.cap) problem = row.name + ' exceeds its rank cap of ' + row.cap + '.'
    return { ...row, ranks, points: ranks * row.cost }
  })
  return { purchases, problem, spent: purchases.reduce((sum, row) => sum + row.points, 0) }
}

export function startingLanguages(draft) {
  // Fallout PDF pp. 9, 45 and FALLOUT-34. Enclave training unlocks these later.
  const locked = draft.species === 'Deathclaw'
  const native = { name: locked ? 'Deathclaw' : draft.nativeLanguage.trim(),
    native: true, spoken: true, literate: !locked, trained: false }
  const selections = locked ? [] : draft.languageTraining
  const rows = languageSkills.map(skill => ({ ...skill, cost: 1, before: 0, cap: 4 }))
  const training = languageTraining(rows, selections, [native])
  const languages = [native, ...selections.map(item => ({ ...item, name: item.name.trim(), trained: true }))]
  return { ...training, locked, native, selections, rows, languages,
    problem: native.name ? training.problem : 'Choose a native language.' }
}
