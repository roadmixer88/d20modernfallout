import { expect, test } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { resolveEvolutionary } from '../../../packages/rules/evolutionary.js'
import { advancedFeatures } from '../../../packages/rules/advanced-features.js'
import { sampleCharacter } from './sample.js'

const character = { ...sampleCharacter, classes: [{ name: 'Evolutionary', levels: 4 }],
  mutations: [{ name: 'Elasticity' }, { name: 'Fangs' }], drawbacks: [], mutationPoints: 1 }
const catalog = progressionCatalog(character, listCampaignRules())
const hero = catalog.classes.find(c => c.name === 'Evolutionary')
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
