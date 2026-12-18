import { expect, test } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { resolveEvolutionary } from '../../../packages/rules/evolutionary.js'
import { advancedFeatures } from '../../../packages/rules/advanced-features.js'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { defenseTotal } from './defense.js'
import { savingThrow } from '../../../packages/rules/character-totals.js'
import { massiveDamageThreshold, applyDamage } from '../../../packages/rules/damage.js'
import { characterSkills } from '../../../packages/compendium/skills.js'
import { skillTotals } from './skill-totals.js'
import { specialRollOptions } from '../../../packages/rules/special-rolls.js'

const character = { ...sampleCharacter, classes: [{ name: 'Evolutionary', levels: 4 }],
  mutations: [{ name: 'Elasticity' }, { name: 'Fangs' }], drawbacks: [], mutationPoints: 1 }
const catalog = progressionCatalog(character, listCampaignRules())
const hero = catalog.classes.find(c => c.name === 'Evolutionary')

test('Enlarged Form explains defensive size benefits on purchase (Future PDF p. 205)', () => {
  const purchase = resolve({ mutationPurchase: 'Enlarged Form · 6 MP' }, { mutationPoints: 6 })
  expect(purchase.errors).toEqual([])
  const mutation = purchase.features.find(feature => feature.name === 'Enlarged Form')
  const benefit = mutation.details.find(([label]) => label === 'Benefit')[1]
  expect(benefit).toContain('maximum height for your size category')
  expect(benefit).toContain('space and reach stay the same')
  expect(benefit).toContain('improved grab or swallow whole can affect you')
})

// Apocalypse p. 44, Future pp. 205–206. Touch ignores both existing armor and increases.
test.each([['Thick Hide', 3, 2], ['Very Thick Hide', 6, 4], ['Scaly Armor', 3, 2], ['Exoskeleton', 5, 3]])('%s increases Defense only while held', (name, cost, bonus) => {
  const purchase = resolve({ mutationPurchase: name + ' · ' + cost + ' MP' }, { mutationPoints: 2 })
  expect(purchase.errors).toEqual([])
  const stat = ['Defense', 13, [['Base', 10], ['Natural armor', 3]]]
  const sheet = { ...character, ...purchase.updated }
  expect(defenseTotal(sheet, stat)[1]).toBe(13 + bonus)
  expect(defenseTotal(sheet, stat, null, { touch: true })[1]).toBe(10)
  const manual = { kind: 'custom', name, effects: [{ op: 'add', target: 'defense.total', value: bonus }] }
  expect(defenseTotal({ ...sheet, conditions: [manual] }, stat)[1]).toBe(13 + bonus)
  const removal = resolve({
    'apocalypse.rule.evolutionary-development': 'Re-Evolution',
    removeMutation1: '3. ' + name + ' · ' + cost + ' MP',
  }, sheet, 7)
  expect(removal.errors).toEqual([])
  expect(defenseTotal({ ...sheet, ...removal.updated }, stat)[1]).toBe(13)
})

test('Skeletal Reinforcement and Brittle Bones shift the inclusive threshold (Future pp. 205–208)', () => {
  const purchase = resolve({ mutationPurchase: 'Skeletal Reinforcement · 5 MP' })
  expect(purchase.errors).toEqual([])
  const sheet = { ...character, ...purchase.updated, hp: 16 }
  expect(massiveDamageThreshold(sheet).threshold).toBe(15)
  expect(applyDamage(sheet, null, 12, true, { combat: true }).conditions).toEqual([])
  expect(massiveDamageThreshold({ ...sheet, feats: [{ name: 'Improved Damage Threshold' }] }).threshold).toBe(18)
  const brittle = { ...character, hp: 16, drawbacks: ['Brittle Bones'] }
  expect(massiveDamageThreshold(brittle).threshold).toBe(9)
  expect(applyDamage(brittle, null, 9, true, { combat: true }).conditions[0].kind).toBe('massive-damage')
})

test.each([
  ['Exoskeleton', 'Scaly Armor · 3 MP'], ['Scaly Armor', 'Exoskeleton · 5 MP'],
  ['Thin Fur Coat', 'Scaly Armor · 3 MP'], ['Thick Fur Coat', 'Exoskeleton · 5 MP'],
  ['Chitin', 'Scaly Armor · 3 MP'], ['Scaly Skin', 'Exoskeleton · 5 MP'],
  ['Thick Fur Coat', 'Thin Fur Coat · 0 MP'], ['Thin Fur Coat', 'Thick Fur Coat · 1 MP'],
  ['Thick Fur Coat', 'Scaly Skin · 0 MP'], ['Scaly Skin', 'Thick Fur Coat · 1 MP'],
  ['Chitin', 'Thick Fur Coat · 1 MP'], ['Scaly Skin', 'Thin Fur Coat · 0 MP'],
])('%s blocks %s (Future pp. 208–209)', (held, mutationPurchase) => {
  const purchase = resolve({ mutationPurchase }, { mutations: [{ name: held }] })
  expect(purchase.errors.join(' ')).toContain('incompatible')
})

test.each([
  ['Elasticity', 4, 'Escape Artist', 10], ['Extra Arms', 6, 'Climb', 4],
  ['Gazing Eye', 4, 'Search', 2], ['Gazing Eye', 4, 'Spot', 2],
  ['Hypersensitivity', 3, 'Search', 2], ['Hypersensitivity', 3, 'Spot', 2], ['Hypersensitivity', 3, 'Listen', 2],
  ['Leaper', 1, 'Jump', 10], ['Webbed Digits', 1, 'Swim', 4], ['Tail', 1, 'Balance', 2], ['Prehensile Tail', 4, 'Balance', 2],
])('%s gives one mutation bonus to %s MP purchase skill %s (Future pp. 205–210)', (name, cost, skillName, amount) => {
  const base = { ...character, mutations: [] }
  const purchase = resolve({ mutationPurchase: name + ' · ' + cost + ' MP' }, { mutations: [], mutationPoints: cost, hasTail: false })
  expect(purchase.errors).toEqual([])
  const sheet = { ...base, ...purchase.updated }
  const skill = characterSkills(sheet).find(row => row.name === skillName)
  const total = actor => Number(skillTotals(actor, skill).check.total)
  expect(total(sheet)).toBe(total(base) + amount)
  const manual = { [skill.id]: [{ source: name, amount }] }
  expect(total({ ...sheet, skillModifiers: manual })).toBe(total(sheet))
  const effect = { op: 'add', target: 'skill.check', value: amount + 1, bonusType: 'mutation' }
  expect(total({ ...sheet, conditions: [{ name: 'Other mutation', effects: [effect] }] })).toBe(total(base) + amount + 1)
})

test('Re-Evolution checks retained coverings, replacements and bank purchases together', () => {
  const features = { 'apocalypse.rule.evolutionary-development': 'Re-Evolution',
    removeMutation1: '1. Thick Fur Coat · 1 MP', replacement1: 'Scaly Skin · 0 MP' }
  const sheet = { mutations: [{ name: 'Thick Fur Coat' }] }
  expect(resolve(features, sheet, 7).errors).toEqual([])
  for (const extra of [{ removeMutation1: '' }, { replacement2: 'Thin Fur Coat · 0 MP' },
    { mutationPurchase: 'Thick Fur Coat · 1 MP' }]) {
    expect(resolve({ ...features, ...extra }, sheet, 7).errors.join()).toContain('incompatible')
  }
})

test('Hypersensitivity shares Search with Gazing Eye and grants Blind-Fight until exchanged', () => {
  const sheet = { ...character, mutations: ['Hypersensitivity', 'Gazing Eye'], feats: [] }
  const search = characterSkills(sheet).find(row => row.name === 'Search')
  const total = actor => Number(skillTotals(actor, search).check.total)
  const miss = { targets: ['roll.custom'], roll: { count: 1, sides: 100 } }
  const rerolls = actor => specialRollOptions(actor, [], miss).filter(option => option.id === 'blind-fight')
  const exchange = resolve({ 'apocalypse.rule.evolutionary-development': 'Re-Evolution',
    removeMutation1: '1. Hypersensitivity · 3 MP', replacement1: 'Leaper · 1 MP' }, sheet, 7)
  expect(exchange.errors).toEqual([])
  const after = { ...sheet, ...exchange.updated }
  expect(total(sheet)).toBe(total(character) + 2)
  expect(total(after)).toBe(total(sheet))
  expect(rerolls(sheet)).toHaveLength(1)
  expect(rerolls(after)).toHaveLength(0)
  for (const actor of [sheet, after]) expect(rerolls({ ...actor, feats: [{ name: 'Blind-Fight' }] })).toHaveLength(1)
})

// Future pp. 206–207.
test.each([['Frailty', 'Fortitude'], ['Lethargy', 'Reflex'], ['Mindslave', 'Will']])('%s reduces only %s', (name, save) => {
  const sheet = { ...character, drawbacks: [{ name }] }
  for (const label of ['Fortitude', 'Reflex', 'Will']) {
    expect(savingThrow(sheet, label).modifier).toBe(savingThrow(character, label).modifier - (label === save ? 2 : 0))
  }
  const manual = { kind: 'custom', name, effects: [{ op: 'add', target: 'save.' + save.toLowerCase(), value: -2 }] }
  expect(savingThrow({ ...sheet, conditions: [manual] }, save).modifier).toBe(savingThrow(character, save).modifier - 2)
})
function resolve(features = {}, changes = {}, levels = 5) {
  const sheet = { ...character, ...changes }
  const draft = { features }
  const grants = advancedFeatures(sheet, {}, { hero, levels }, draft)
  const updated = resolveEvolutionary(sheet, grants, draft, catalog)
  return { updated, ...grants }
}

test.each([['Skeletal Reinforcement', 5], ['Enlarged Form', 6]])('FUTURE-91 Neutrad Dependency costs six MP against %s (Future p. 207)', (name, cost) => {
  const result = resolve({
    'apocalypse.rule.evolutionary-development': 'Re-Evolution',
    removeMutation1: '1. ' + name + ' · ' + cost + ' MP', removeDrawback: '1. Neutrad Dependency · 6 MP',
  }, { mutations: [{ name }], drawbacks: [{ name: 'Neutrad Dependency' }] }, 7)
  if (cost === 5) expect(result.errors.join()).toContain('exceeds the Re-Evolution allowance')
  else {
    expect(result.errors).toEqual([])
    expect(result.updated.drawbacks).toEqual([])
  }
})

test('FUTURE-92 removing one four-point Ability Decay preserves its sibling on reload (Future p. 204)', () => {
  const drawbacks = ['STR','CON'].map(option => ({ name: 'Ability Decay', option }))
  const result = resolve({
    'apocalypse.rule.evolutionary-development': 'Re-Evolution',
    removeMutation1: '1. Elasticity · 4 MP', removeDrawback: '2. Ability Decay · 4 MP',
  }, { drawbacks }, 7)
  expect(result.errors).toEqual([])
  const data = new Map()
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  saveCharacter(storage, { ...character, created: true, id: 'decay', ...result.updated })
  expect(loadCharacter(storage).drawbacks).toEqual([drawbacks[0]])
})

test.each(['Acidic Saliva', 'Venomous Bite'])('490a-H2 Re-Evolution cannot leave %s without a natural bite', name => {
  // Future pp. 204, 206, 210. Apocalypse pp. 95–96.
  const hero = { species: 'Human', mutations: [{ name: 'Fangs' }], mutationPoints: 4 }
  const cost = name === 'Acidic Saliva' ? 1 : 4
  const bought = resolve({ mutationPurchase: name + ' · ' + cost + ' MP' }, hero, 6)
  expect(bought.errors).toEqual([])
  const sheet = { ...hero, ...bought.updated }
  const exchange = { 'apocalypse.rule.evolutionary-development': 'Re-Evolution', removeMutation1: '1. Fangs · 1 MP' }
  const replace = { ...exchange, replacement1: 'Leaper · 1 MP' }
  expect(resolve(replace, sheet, 7).errors.join()).toContain('requires a natural bite')
  expect(resolve(exchange, sheet, 7).errors.join()).toContain('requires a natural bite')
  expect(resolve(replace, { ...sheet, naturalBite: true }, 7).errors).toEqual([])
  expect(resolve(replace, { ...sheet, species: 'Deathclaw' }, 7).errors).toEqual([])
  expect(resolve({ ...exchange, replacement1: 'Fangs · 1 MP' }, sheet, 7).errors).toEqual([])
  const legacy = { ...sheet, mutationHistoryIncomplete: true }
  expect(resolve(exchange, legacy, 7).errors.join()).toContain('Natural bite required')
  expect(resolve({ ...exchange, naturalBite: 'GM confirmed' }, legacy, 7).errors).toEqual([])
  expect(resolve({ ...exchange, removeMutation2: '1. ' + name + ' · ' + cost + ' MP' }, sheet, 7).errors).toEqual([])
})

// D20 Apocalypse PDF pp. 95–96. Each new character level allows one optional
// purchase, including a basic class level taken after Additional Mutation.
test('banks MP or spends it once with approved campaign costs', () => {
  expect(resolve().updated).toEqual({ mutationPoints: 5 })
  const purchase = resolve({ mutationPurchase: 'Echolocator · 5 MP' })
  expect(purchase.errors).toEqual([])
  expect(purchase.updated.mutationPoints).toBe(0)
  expect(purchase.updated.mutations.at(-1)).toMatchObject({ name: 'Echolocator', mutationPointCost: 5 })
  expect(character.mutations).toHaveLength(2)
  const basic = { features: [], errors: [], choices: [], replaces: [] }
  const next = resolveEvolutionary(character, basic, { features: { mutationPurchase: 'Leaper · 1 MP' } }, catalog)
  expect(next.mutationPoints).toBe(0)
  expect(next.mutations.at(-1).name).toBe('Leaper')
  expect(resolve({ mutationPurchase: 'Wings · 6 MP' }).errors.length).toBeGreaterThan(0)
})

test('Re-Evolution has its own budget after drawback removal and does not spend the bank', () => {
  const features = {
    'apocalypse.rule.evolutionary-development': 'Re-Evolution',
    removeMutation1: '1. Elasticity · 4 MP', removeDrawback: '1. Reduced Speed · 3 MP',
    replacement1: 'Leaper · 1 MP',
  }
  const sheet = { drawbacks: [{ name: 'Reduced Speed' }] }
  const result = resolve(features, sheet, 7)
  expect(result.errors).toEqual([])
  expect(result.updated.mutationPoints).toBe(1)
  expect(result.updated.drawbacks).toEqual([])
  expect(result.updated.mutations.map(m => m.name)).toEqual(['Fangs', 'Leaper'])
  expect(resolve({ ...features, replacement1: 'Darkvision · 3 MP' }, sheet, 7).errors).toHaveLength(1)
  expect(resolve({ ...features, removeMutation1: '' }, sheet, 7).errors).toHaveLength(1)
})

// Future pp. 201–210. Apocalypse pp. 39–55. Origin restrictions and power unlocks still apply.
test('validates conflicts, missing history, and the unlocked power tier', () => {
  const pick = { mutationPurchase: 'Thick Hide · 3 MP' }
  expect(resolve(pick, { drawbacks: [{ name: 'Thin Skin' }] }).errors.join()).toContain('incompatible')
  const legacy = resolve(pick, { mutations: undefined })
  expect(legacy.errors.join()).toContain('Compatibility')
  expect(legacy.updated.mutationHistoryIncomplete).toBe(true)
  const power = { mutationPurchase: 'Psionic Talent, Minor · 2 MP' }
  const slot = resolve(power).choices.find(c => c.key === 'mutationPurchase-power')
  expect(slot.options.length).toBeGreaterThan(0)
  expect(slot.options).not.toContain('Attraction')
  expect(resolve({ ...power, [slot.key]: slot.options[0] }).errors).toEqual([])
})
