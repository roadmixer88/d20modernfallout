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

// Core pp. 33–34. One named capability per occupation choice. CORE-05
// distinguishes free language grants from ranks bought with skill points.
function mergeLanguages(items) {
  const combined = new Map()
  for (const item of items) {
    const name = key(item.name)
    const prior = combined.get(name)
    if (!prior) combined.set(name, { ...item })
    else {
      prior.spoken ||= !!item.spoken
      prior.literate ||= !!item.literate
      prior.trained ||= !!item.trained
    }
  }
  return [...combined.values()]
}

export function startingLanguages(draft, occupationChoices = []) {
  // Fallout PDF pp. 9, 45 and FALLOUT-34. Enclave training unlocks these later.
  const locked = draft.species === 'Deathclaw'
  const native = { name: locked ? 'Deathclaw' : draft.nativeLanguage.trim(),
    native: true, spoken: true, literate: !locked, trained: false }
  const selections = locked ? [] : draft.languageTraining
  const rows = languageSkills.map(skill => ({ ...skill, cost: 1, before: 0, cap: 4 }))
  const awards = locked ? [] : rows.filter(row => occupationChoices.includes(row.name)).map(({ mode }) => ({
    name: draft.occupationLanguages?.[mode]?.trim() ?? '', spoken: mode === 'spoken', literate: mode === 'literate', trained: false,
  }))
  const grantProblem = awards.length && !native.name ? 'Choose a native language.'
    : awards.some(item => !item.name) ? 'Enter a language for each occupation choice.'
    : awards.some(item => key(item.name) === key(native.name)) ? 'Choose a language other than your native language.' : ''
  const grants = mergeLanguages(awards.filter(item => item.name))
  const training = languageTraining(rows, selections, [native, ...grants])
  const languages = mergeLanguages([native, ...grants, ...selections.map(item => ({ ...item, name: item.name.trim(), trained: true }))])
  return { ...training, locked, native, selections, rows, languages, grants, grantProblem,
    problem: native.name ? grantProblem || training.problem : 'Choose a native language.' }
}
