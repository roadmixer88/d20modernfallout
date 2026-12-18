import { expect, test } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { levelUp } from '../../../packages/rules/level-up.js'
import { sampleCharacter } from './sample.js'

// Fallout PDF pp. 15–16, 19. Advance through the normal ninth-level general feat.
function advance(remove, add, sheet = {}, choices = {}) {
  const hero = { ...sampleCharacter, species: 'Human', level: 8, effectiveLevel: 8, xp: 60000,
    classes: [{ name: 'Strong', levels: 8 }], talents: [], specialAbilities: [{ name: remove }], ...sheet }
  const draft = { classId: 'core.class.strong-hero', hpRoll: 4, profession: 3,
    talent: { id: 'core.talent.melee-smash' }, general: choices.general ?? { id: 'fallout.feat.mutate' },
    exchange: { remove, add, ...choices }, traitFeat: choices.feat }
  const catalog = progressionCatalog(hero, listCampaignRules())
  const { budget } = levelUp(hero, catalog, draft)
  return levelUp(hero, catalog, { ...draft, purchases: { 'core.skill.climb': budget } })
}
const granted = (name, source) => ({ name, details: [['Source', source]] })
const play = (hero, name) => hero.play.find(row => row[0] === name)[1]

// Core pp. 83–84, 90. Fallout pp. 16, 19 and FALLOUT-51.
function chainHero(legacy) {
  const weaponFeat = (name, option) => legacy ? granted(name + ' (' + option + ')', 'Starting feat')
    : { ...granted(name, 'Starting feat'), option }
  const proficiency = 'Exotic Melee Weapon Proficiency'
  return { species: 'Ghoul', feats: [
    weaponFeat(proficiency, 'Chain'), weaponFeat(proficiency, 'Kama'),
  ] }
}

test.each([false, true])('490a-H1 Mutate blocks lost Chain proficiency even with GM confirmation (legacy %s)', legacy => {
  const ghoul = chainHero(legacy)
  ghoul.feats.push({ name: 'Weapon Focus (Chain)' }, { name: 'Weapon Finesse', option: 'Chain' })
  const apply = weapon => advance('Fear the Reaper', 'Kamikaze', ghoul,
    { confirmed: true, bonus: 'Exotic Melee Weapon Proficiency (' + weapon + ')' })
  const result = apply('Chain')
  expect(result.errors.join()).toContain('Weapon Focus')
  expect(result.errors.join()).toContain('Weapon Finesse')
  expect(result.character).toBeNull()
  expect(apply('Kama').errors).toEqual([])
})

test.each([false, true])('490a-M1 level-up offers and awards Weapon Focus only for proficient exotic weapons (legacy %s)', legacy => {
  const ghoul = chainHero(legacy)
  const apply = option => advance('Jinxed', '', ghoul, { general: { id: 'core.feat.weapon-focus', option, confirmed: true } })
  const result = apply('Chain')
  expect(result.slots.find(s => s.key === 'general').choices).toContain('Chain')
  expect(result.errors).toEqual([])
  expect(result.character.feats.at(-1)).toMatchObject({ name: 'Weapon Focus', option: 'Chain' })
  expect(apply('Three-section staff').character).toBeNull()
})

test('Mutate needs an owned trait, a distinct eligible replacement and any required choices', () => {
  expect(advance('Jinxed', 'Kamikaze', { specialAbilities: [] }).errors.join()).toContain('starting trait')
  for (const add of ['Jinxed', 'Glowing One', 'Tech Wizard']) expect(advance('Jinxed', add).character).toBeNull()
  const { character } = advance('Jinxed', 'Kamikaze')
  const neutral = advance('Jinxed', 'Fast Shot').character
  expect(play(character, 'Defense')).toBe(play(neutral, 'Defense') - 2)
  expect(play(character, 'Initiative')).toBe('+4')
  expect(character.specialAbilities.map(t => t.name)).toEqual(['Kamikaze'])
  expect(character.feats.at(-1).option).toBe('Jinxed → Kamikaze')
  expect(advance('Kamikaze', 'Small Frame').character.abilities.find(a => a.key === 'DEX').score).toBe(15)
})

test('Ham Fisted and Tech Wizard exchange skills and preserve independent grants', () => {
  const sheet = { feats: [granted('Brawl', 'Occupation, Ham Fisted')],
    skillModifiers: { 'core.skill.computer-use': [{ source: 'Ham Fisted', amount: -4 }] } }
  const { character } = advance('Ham Fisted', 'Tech Wizard', sheet, { skill: 'Computer Use', confirmed: true })
  expect(character.feats[0]).toEqual(granted('Brawl', 'Occupation'))
  expect(character.skillModifiers['core.skill.computer-use']).toEqual([{ source: 'Tech Wizard', amount: 2 }])
  const next = advance('Tech Wizard', 'Ham Fisted', { skillModifiers: character.skillModifiers }).character
  expect(next.feats).toContainEqual(granted('Brawl', 'Ham Fisted'))
  expect(next.skillModifiers['core.skill.computer-use']).toEqual([{ source: 'Ham Fisted', amount: -4 }])
})

test('Good Natured offers only the listed feats and restores proficiency on removal', () => {
  const sheet = { feats: [granted('Simple Weapons Proficiency', 'Class')] }
  const trade = { proficiency: 'Exchange', confirmed: true }
  expect(advance('Jinxed', 'Good Natured', sheet, { ...trade, feat: { id: 'core.feat.dodge' } }).character).toBeNull()
  const { character } = advance('Jinxed', 'Good Natured', sheet, { ...trade, feat: { id: 'core.feat.gearhead' } })
  expect(character.feats.map(f => f.name)).toEqual(['Mutate', 'Gearhead'])
  const back = advance('Good Natured', 'Jinxed', { feats: [granted('Gearhead', 'Good Natured')] }, { confirmed: true })
  expect(back.character.feats).toContainEqual(sheet.feats[0])
  const legacy = { feats: [{ name: 'Gearhead' }, { name: 'Trustworthy' }] }
  expect(advance('Good Natured', 'Jinxed', legacy, { confirmed: true }).character).toBeNull()
  const restored = advance('Good Natured', 'Ham Fisted', legacy, { confirmed: true, bonus: 'Gearhead' })
  expect(restored.character.feats.map(f => f.name)).toEqual(['Trustworthy', 'Simple Weapons Proficiency', 'Brawl', 'Mutate'])
})

test('Fear the Reaper requires a complication and awards a currently legal starting feat', () => {
  const ghoul = { species: 'Ghoul' }
  const choices = { feat: { id: 'core.feat.toughness' } }
  expect(advance('Jinxed', 'Fear the Reaper', ghoul, choices).errors.join()).toContain('complication')
  const result = advance('Jinxed', 'Fear the Reaper', ghoul, { ...choices, complication: true })
  expect(result.errors).toEqual([])
  expect(result.character.specialAbilities[0].option).toBe('Toughness')
  expect(result.hpGain).toBe(8)
})

test('legacy Fear the Reaper removes one identified award only, with GM review', () => {
  const ghoul = { species: 'Ghoul', feats: [granted('Toughness', 'Starting feat, Starting feat')] }
  const apply = choices => advance('Fear the Reaper', 'Jinxed', ghoul, choices)
  expect(apply({}).errors.join()).toContain('original fear')
  expect(apply({ bonus: 'Toughness' }).errors.join()).toContain('GM')
  const result = apply({ bonus: 'Toughness', confirmed: true })
  expect(result.character.feats[0]).toEqual(granted('Toughness', 'Starting feat'))
  expect(result.hpGain).toBe(2)
})

test('GM confirmation cannot bypass known feat or Old Ass Ghoul dependencies (Fallout p. 29)', () => {
  const sheet = { feats: [granted('Brawl', 'Ham Fisted'), { name: 'Improved Brawl' }] }
  expect(advance('Ham Fisted', 'Jinxed', sheet, { confirmed: true }).errors.join()).toContain('Improved Brawl requires Brawl')
  const legacy = { feats: [{ name: 'Brawl' }, { name: 'Improved Brawl' }] }
  expect(advance('Ham Fisted', 'Jinxed', legacy, { confirmed: true }).character).toBeNull()
  expect(advance('Ham Fisted', 'Jinxed', legacy, { confirmed: true, brawl: 'Ham Fisted only' }).errors.join())
    .toContain('Improved Brawl requires Brawl')
  const ghoul = { species: 'Ghoul', classes: [{ name: 'Strong', levels: 7 }, { name: 'Old Ass Ghoul', levels: 1 }],
    feats: [granted('Toughness', 'Starting feat')] }
  expect(advance('Fear the Reaper', 'Jinxed', ghoul, { bonus: 'Toughness', confirmed: true }).errors.join())
    .toContain('Old Ass Ghoul requires Fear the Reaper')
})

test('Mutate cannot reduce a score below 1 or invalidate an ability prerequisite', () => {
  const abilities = (key, score) => sampleCharacter.abilities.map(a => a.key === key ? { ...a, score } : a)
  const mutant = { species: 'Super Mutant', effectiveLevel: 10, abilities: abilities('CHA', 2) }
  expect(advance('Jinxed', 'Vat Skin', mutant, { confirmed: true }).errors.join()).toContain('at least 1')
  const agile = { abilities: abilities('DEX', 13), feats: [{ name: 'Dodge' }] }
  expect(advance('Small Frame', 'Fast Shot', agile, { confirmed: true }).errors.join()).toContain('Dodge requires')
})
