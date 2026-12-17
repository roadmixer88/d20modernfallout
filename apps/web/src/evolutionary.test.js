import { expect, test } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { resolveEvolutionary } from '../../../packages/rules/evolutionary.js'
import { advancedFeatures } from '../../../packages/rules/advanced-features.js'
import { sampleCharacter } from './sample.js'
import { defenseTotal } from './defense.js'
import { savingThrow } from '../../../packages/rules/character-totals.js'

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

// Apocalypse p. 44. Existing natural armor and mutation increases are both ignored on touch.
test.each([['Thick Hide', 3, 2], ['Very Thick Hide', 6, 4]])('%s increases Defense only while held', (name, cost, bonus) => {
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
