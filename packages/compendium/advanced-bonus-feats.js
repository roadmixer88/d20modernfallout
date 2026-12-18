import { generalFeats } from './feat-options.js'
import apocalypse from '../../rules/converted/apocalypse-player-characters.json' with { type: 'json' }
import sunrise from '../../rules/converted/apocalypse-player-atomic-sunrise.json' with { type: 'json' }
import plague from '../../rules/converted/apocalypse-player-plague-world.json' with { type: 'json' }
import future from '../../rules/converted/future-player-opening.json' with { type: 'json' }
import future16 from '../../rules/converted/future-page-016.json' with { type: 'json' }

// Past PDF p. 36, PAST-03. This list exists only in prose. Keep it distinct
// from the Future Explorer whose spacecraft-only options are excluded.
const expedition = [
  'Aircraft Operation', 'Alertness', 'Animal Affinity', 'Cautious', 'Educated',
  'Exotic Melee Weapon Proficiency', 'Force Stop', 'Renown', 'Studious',
  'Vehicle Dodge', 'Vehicle Expert', 'Windfall',
]
const grants = new Map([apocalypse, sunrise, plague].flatMap(book => book.records
  .filter(record => record.id.endsWith('-bonus-feat'))
  .map(record => [record.id, record.allowedFeats ?? record.parameters?.featOptions])))

const aliases = new Map([
  ['Sharp Shooter', 'Sharpshooter'],
  ['Street Fighting', 'Streetfighting'],
  ['Archaic Weapon Proficiency', 'Archaic Weapons Proficiency'],
])

// Future PDF pp. 12–16 uses structured effects. Apocalypse PDF pp. 59–60
// already includes reviewed summaries in the feat notes.
const futureBenefits = {
  'action-boost': 'Roll d8s instead of d6s when spending an action point to boost a result.',
  'craft-cybernetics': 'Build a cybernetic attachment within the campaign Progress Level. Each 24-hour attempt requires DC 30 checks in both Craft specialties.',
  'cybernetic-surgery': 'Install or remove a cybernetic attachment with a DC 20 Treat Injury check over 1d4 hours.',
  cybertaker: 'Increase safe cybernetic attachment capacity by one. Multiple selections stack.',
  'jack-of-all-trades': 'Use skills untrained, including trained-only and exclusive skills. Normal rank purchase limits still apply.',
  mastercrafter: 'Create or upgrade an object with one +1 to +3 mastercraft improvement. Double the work time and spend 250 XP per bonus point.',
  'nerve-pinch': 'A successful unarmed attack can forgo damage to paralyze a suitable target for 1d4+1 rounds on a failed Fortitude save.',
  oathbound: 'Make the chosen allegiance primary. Successful aid gives +3 to an ally who shares it. Gain +1 on attacks against those who lack it. Only after breaking the oath and losing its benefits may you take this feat again for another allegiance.',
  salvage: 'A successful Search check after the listed salvage time increases Wealth. Each object can yield this benefit once.',
  'ultra-immune-system': 'Gain +2 on Fortitude saves against poison, disease and radiation sickness. Treat permanent ability drain as temporary ability damage.',
}

const abilityRefs = {
  'ability.con.score': 'ability.constitution.score',
  'ability.int.score': 'ability.intelligence.score',
}
function normalizeRequirement(rule) {
  if (rule.ref) return { ref: abilityRefs[rule.ref] ?? rule.ref }
  if (!rule.op) return rule
  const args = rule.args.map(normalizeRequirement)
  if (rule.op === 'has' && args[0].ref === 'character.feats' && !args[1].includes('.')) {
    args[1] = 'core.feat.' + args[1]
  }
  return { ...rule, args }
}

function importedFeat(book, feat) {
  const { id, name, source, prerequisites, choices, selection } = feat
  const slug = id.split('.').at(-1)
  const result = {
    id, name, source: { file: book.sourcePdf, ...source },
    prerequisites: normalizeRequirement(prerequisites),
    benefit: book === apocalypse ? feat.notes[0] : futureBenefits[slug],
    choices, selection,
  }
  if (['craft-cybernetics', 'mastercrafter'].includes(slug)) result.ruling = 'FUTURE-02'
  if (slug === 'oathbound') result.selection = { repeatable: true, uniqueBy: 'allegiance' }
  if (slug === 'mutation-damage-boost') {
    result.choices = [{ id: 'mutation', count: 1, optionsFrom: 'character.mutations' }]
    result.selection = { repeatable: true, uniqueBy: 'mutation' }
  }
  return result
}

const lookup = new Map()
function register(option) {
  for (const key of [option.id, option.name, option.id.split('.').at(-1)]) lookup.set(key, option)
}
for (const book of [apocalypse, future, future16]) {
  for (const feat of book.records.filter(record => record.kind === 'feat')) {
    if (book === apocalypse || Object.hasOwn(futureBenefits, feat.id.split('.').at(-1))) register(importedFeat(book, feat))
  }
}
// The campaign versions take precedence over similarly named imports.
for (const { id, name } of generalFeats) register({ id, name })
register({
  id: 'fallout.feat.exotic-weapon-proficiency-energy-weapons',
  name: 'Exotic Weapon Proficiency (Energy Weapons)',
  source: { file: 'Fallout d20 Rules.pdf', pdfPages: [26, 37] },
  ruling: 'FALLOUT-37',
  prerequisites: { op: 'has', args: [{ ref: 'character.feats' }, 'core.feat.personal-firearms-proficiency'] },
  benefit: 'Grants the Energy Weapons specialization shared by Scribe and Master Tech.',
})

// Fallout PDF pp. 23–45 uses comma-separated option fields. The commas in
// armor groups separate independent feats and other parenthetical text is part of the name.
function falloutOptions(text) {
  return text.split(/, (?![^()]*\))/).flatMap(name => {
    const group = /^Armor Proficiency \((light(?:, medium(?:, heavy| or heavy)?)?)\)$/.exec(name)
    return group ? group[1].split(/, | or /).map(weight => 'Armor Proficiency (' + weight + ')') : [name]
  })
}

export function advancedBonusFeats(record) {
  const list = record.featureChoiceLists?.bonusFeat ?? record.featureChoiceLists?.['bonus-feat']
  const keys = record.id === 'past.class.explorer' ? expedition
    : list?.options ?? record.bonusFeats?.choices?.map(choice => choice.featKey)
      ?? grants.get(record.id.replace('.class.', '.rule.') + '-bonus-feat')
      ?? (record.bonusFeatOptions ? falloutOptions(record.bonusFeatOptions) : [])
  const options = new Map()
  for (const key of keys) {
    if (['aircraft-operation-spacecraft', 'spacer', 'zero-g-training', 'alien-weapons-proficiency'].includes(key)) continue
    // Apocalypse PDF p. 63 and Core PDF pp. 83–84. This is one award
    // with two eligible families, each retaining its own specialization.
    if (record.id === 'apocalypse.class.salvager' && key === 'Exotic Weapon Proficiency') {
      for (const id of ['core.feat.exotic-firearms-proficiency', 'core.feat.exotic-melee-weapon-proficiency']) {
        options.set(id, { ...lookup.get(id), ruling: 'APOCALYPSE-12' })
      }
      continue
    }
    const match = lookup.get(aliases.get(key) ?? key)
    if (match) options.set(match.id, match)
    else {
      const id = record.id + '.option.' + key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
      options.set(id, { id, name: key, reviewKind: 'implementation', restriction: 'This class option has no linked feat record yet.' })
    }
  }
  // FUTURE-95. Future p. 12 adds a Soldier option. Use the Fallout
  // proficiency so prerequisites and FALLOUT-35 effects remain shared.
  if (record.id === 'core.class.soldier') {
    const powered = lookup.get('fallout.feat.armor-proficiency-powered')
    options.set(powered.id, { ...powered, ruling: 'FUTURE-95' })
  }
  return [...options.values()]
}
