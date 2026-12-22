import { expect, test } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { progressionState } from '../../../packages/rules/advancement.js'
import { levelUp } from '../../../packages/rules/level-up.js'
import { maximumHp, savingThrow } from '../../../packages/rules/character-totals.js'
import { buildCharacter, creationContext, initialDraft } from './character-creation.js'
import { sampleCharacter } from './sample.js'

const rowan = { ...sampleCharacter, xp: 11000, abilities: sampleCharacter.abilities.map(a =>
  a.key === 'CON' ? { ...a, score: 13 } : a) }
const draft = {
  classId: 'core.class.strong-hero', increase: 'CON', talent: { id: 'core.talent.improved-extreme-effort' },
  hpRoll: 4, purchases: { 'core.skill.climb': 5 }, profession: 3,
}
const apply = (sheet, choices) => levelUp(sheet, progressionCatalog(sheet), choices)
const stat = (rows, name) => rows.find(([label]) => label === name)[1]

test('a Charismatic level preserves earlier Charm selections and stores a new one', () => {
  const hero = { ...rowan, classes: [{ name: 'Charismatic', levels: 2 }, { name: 'Smart', levels: 1 }],
    talents: [{ name: 'Charm', option: 'Agender' }] }
  const { character, errors } = apply(hero, { ...draft, classId: 'core.class.charismatic-hero',
    talent: { id: 'core.talent.charm', option: 'All genders' },
    purchases: { 'core.skill.bluff': 7, 'core.skill.diplomacy': 2 } })
  expect(errors).toEqual([])
  expect(character.talents.map(t => t.option)).toEqual(['Agender', 'All genders'])
})

// Core PDF pp. 19, 40–42. Preserve six missing HP and Rowan's personal saves.
test('a single award updates the entire sheet and caps XP before the following threshold', () => {
  const before = structuredClone(rowan)
  const { character, errors, hpGain } = apply(rowan, draft)
  expect(errors).toEqual([])
  expect(hpGain).toBe(9)
  expect(character).toMatchObject({
    level: 4, effectiveLevel: 4, xp: 9999, hp: 27, actionPoints: 11,
    classes: [{ name: 'Strong', levels: 3 }, { name: 'Smart', levels: 1 }],
    rankCaps: { class: 7, crossClass: 3.5 },
    advancementHistory: [{ level: 4, hpRoll: 4, hpGain: 9, skillPoints: 5 }],
  })
  expect(maximumHp(character)).toBe(33)
  expect(savingThrow(character, 'Fortitude').modifier).toBe(5)
  expect(savingThrow(character, 'Reflex').modifier).toBe(4)
  expect(stat(character.saves, 'Wealth')).toBe('+4')
  expect(stat(character.combat, 'Melee')).toBe('+5')
  expect(character.skills.find(s => s.name === 'Climb').ranks).toBe(5)
  expect(character.talents.at(-1).name).toBe('Improved Extreme Effort')
  expect(progressionState(character, progressionCatalog(character)).remaining).toBe(1)
  expect(rowan).toEqual(before)
})

// Core Rulebook PDF pp. 47, 71, 74 and Fallout d20 Rules PDF p. 45.
test('basic classes can buy language ranks independently and upgrade prior literacy', () => {
  const reader = { ...rowan, species: 'Human', languages: [{ name: 'French', spoken: false, literate: true }] }
  const choices = { ...draft,
    purchases: { 'core.skill.climb': 3, 'core.skill.speak-language': 1, 'core.skill.read-write-language': 1 },
    languages: [{ name: 'French', spoken: true }, { name: 'Italian', literate: true }] }
  const result = apply(reader, choices)
  expect(result.errors).toEqual([])
  expect(result.training.spent).toBe(5)
  expect(result.character.languages).toEqual([
    { name: 'French', spoken: true, literate: true, trained: true },
    { name: 'Italian', spoken: false, literate: true, trained: true },
  ])
  expect(result.character.skills.filter(skill => skill.name.endsWith('Language')).map(skill => skill.ranks)).toEqual([1, 1])
  expect(apply(reader, { ...choices, languages: [{ name: ' french ', spoken: true, literate: true }] })
    .errors).toContain('Choose a new language for Read/Write Language.')
  expect(apply({ ...reader, species: 'Deathclaw' }, choices).errors).toContain('Remove unavailable skill purchases.')
})

test('invalid or incomplete choices never produce a partially updated sheet', () => {
  for (const changes of [{ hpRoll: 0 }, { hpRoll: 9 }, { hpRoll: 2.5 }, { increase: '' }, { purchases: {} },
    { talent: undefined }, { profession: null }, { classId: 'missing' }]) {
    const result = apply(rowan, { ...draft, ...changes })
    expect(result.character).toBeNull()
    expect(result.errors.length).toBeGreaterThan(0)
  }
  for (const xp of [null, 5999]) expect(apply({ ...rowan, xp }, draft).character).toBeNull()
})

// Fallout d20 Rules PDF p. 22 and Core PDF pp. 40–45.
test('Smarty Pants permits full ranks at creation and when advancing in another class', () => {
  const creation = { ...initialDraft, className: 'Smart', background: 'Wastelander',
    buy: { STR: 14, DEX: 14, CON: 14, INT: 14, WIS: 12, CHA: 10 },
    talent: 'Smarty Pants 1', talentOption: 'Hide', ranks: { 'core.skill.hide': 4 } }
  const context = creationContext(creation)
  const hide = context => context.purchases.find(skill => skill.name === 'Hide')
  expect(hide(creationContext({ ...creation, talentOption: 'Climb' }))).toMatchObject({ cost: 1, cap: 2 })
  expect(hide(context)).toMatchObject({ cost: 1, cap: 4, ranks: 4 })
  const created = buildCharacter(creation, context)
  const result = apply({ ...created, xp: 1000 }, {
    classId: 'core.class.tough-hero', hpRoll: 3, talent: { id: 'core.talent.robust' },
    purchases: { 'core.skill.hide': 1, 'core.skill.climb': 4 },
  })
  expect(result.errors).toEqual([])
  expect(result.training.rows.find(skill => skill.name === 'Hide')).toMatchObject({ before: 4, cost: 1, cap: 5 })
  expect(result.character.skills.find(skill => skill.name === 'Hide')).toMatchObject({
    classContext: 'Class skill (Smarty Pants)', ranks: 5,
  })
})

// Core PDF pp. 26, 40–42, 86, 89. New class, general feat and repeat advancement.
test('a created character gains Robust once and receives later Tough levels plus Toughness', () => {
  const creation = { ...initialDraft, className: 'Strong', background: 'Wastelander', talent: 'Extreme Effort',
    buy: { STR: 14, DEX: 14, CON: 14, INT: 14, WIS: 12, CHA: 10 } }
  const created = buildCharacter(creation, creationContext(creation))
  const tough = { classId: 'core.class.tough-hero', hpRoll: 3, purchases: { 'core.skill.climb': 5 } }
  const first = apply({ ...created, xp: 1000 }, { ...tough, talent: { id: 'core.talent.robust' } })
  expect(first.errors).toEqual([])
  expect(first.hpGain).toBe(6)
  expect(first.character.classes.at(-1)).toMatchObject({ name: 'Tough', levels: 1 })
  const second = apply({ ...first.character, xp: 3000 }, {
    ...tough, purchases: { 'core.skill.concentration': 5 },
    bonus: { id: 'core.feat.toughness' }, general: { id: 'core.feat.improved-initiative' },
  })
  expect(second.errors).toEqual([])
  expect(second.hpGain).toBe(9)
  expect(second.character.hp).toBe(created.hp + 15)
  expect(second.character.advancementHistory).toHaveLength(2)
  expect(stat(second.character.play, 'Initiative')).toBe('+6')
  expect(stat(second.character.saves, 'Wealth')).toBeNull()
})

// Core PDF pp. 40–42, 171–172. Entry checks use ranks before training.
test('an advanced class records its feature and remains resolvable on the next level', () => {
  const sheet = { ...rowan, species: 'Human' }
  const catalog = progressionCatalog(sheet, listCampaignRules())
  const choice = { classId: 'core.class.infiltrator', hpRoll: 2, increase: 'DEX', profession: 3,
    purchases: { 'core.skill.climb': 7, 'core.skill.balance': 2 } }
  const pending = levelUp(sheet, catalog, { ...choice, advancedConfirmed: true })
  expect(pending.character).toBeNull()
  expect(pending.errors.join()).toContain('Hide 6 ranks')
  const skills = [{ name: 'Hide', ranks: 6 }, { name: 'Move Silently', ranks: 6 }]
  const result = levelUp({ ...sheet, skills }, catalog, choice)
  expect(result.errors).toEqual([])
  expect(result.character.specialAbilities.at(-1)).toMatchObject({ name: 'Sweep', id: 'core.rule.infiltrator-sweep' })
  const next = progressionState(result.character, catalog)
  expect(next.options.find(o => o.hero.id === choice.classId).levels).toBe(2)
})

test('a Dexterity modifier increase updates both totals and detailed rows on legacy sheets', () => {
  const sheet = { ...rowan, abilities: rowan.abilities.map(a => a.key === 'DEX' ? { ...a, score: 15 } : a) }
  const { character } = apply(sheet, { ...draft, increase: 'DEX' })
  expect(stat(character.play, 'Defense')).toBe(16)
  expect(stat(character.play.find(([name]) => name === 'Defense')[2], 'Dexterity')).toBe('+3')
  expect(stat(character.combat, 'Ranged')).toBe('+6')
  expect(savingThrow(character, 'Reflex').modifier).toBe(5)
  expect(character.skills.find(s => s.name === 'Tumble')).toMatchObject({ abilityMod: '+3', total: '+4' })
})

test('Level application refuses HP and action point totals that cannot round-trip through storage', () => {
  for (const key of ['hp', 'actionPoints']) {
    const result = apply({ ...rowan, [key]: Number.MAX_SAFE_INTEGER }, draft)
    expect(result.character).toBeNull()
    expect(result.errors.join(' ')).toContain('too large to save')
  }
  const safe = apply({ ...rowan, actionPoints: Number.MAX_SAFE_INTEGER - 7 }, draft)
  expect(safe.character.actionPoints).toBe(Number.MAX_SAFE_INTEGER)
})
