import { expect, test } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { settingProfiles } from '../../../packages/compendium/setting-profiles.js'
import { characterSkills } from '../../../packages/compendium/skills.js'
import { previewLevel, progressionState } from '../../../packages/rules/advancement.js'
import { improvisedAttack, namedOptions } from '../../../packages/rules/attack-options.js'
import { previewFeats } from '../../../packages/rules/feat-preview.js'
import { startingFeatProblem } from '../../../packages/rules/starting-feats.js'
import { creationContext, initialDraft } from './character-creation.js'
import { sampleCharacter } from './sample.js'
import { namedAttacks } from './views/attack-profiles.jsx'

function hero(scores, feats = []) {
  return { ...sampleCharacter, species: 'Human', level: 2, classes: [{ name: 'Strong', levels: 2 }],
    feats: feats.map(name => ({ name })), talents: [],
    abilities: sampleCharacter.abilities.map(a => ({ ...a, score: scores[a.key] ?? a.score })) }
}

test.each([[12, 24, 6], [8, 16, 4]])('CORE-03 Dedicated with INT %i at creation and on multiclass entry (Core pp. 20, 29)', (INT, first, later) => {
  const rolled = { STR: 12, DEX: 12, CON: 12, INT, WIS: 12, CHA: 12 }
  const draft = { ...initialDraft, method: 'rolled', rolled, className: 'Dedicated' }
  expect(creationContext(draft).stats.skillPoints).toBe(first)
  const sheet = hero({ INT })
  const catalog = progressionCatalog(sheet)
  const state = progressionState(sheet, catalog)
  const next = state.options.find(o => o.hero.name === 'Dedicated')
  expect(previewLevel(sheet, catalog, state, next).skillPoints).toBe(later)
})

test('CORE-16 equipped Benelli M4 matches Mossberg and Beretta M3P remains semiautomatic (Core pp. 97, 101)', () => {
  const catalog = settingProfiles([])
  const weapons = ['Mossberg pump shotgun', 'Benelli M4', 'Beretta M3P'].map(name => ({
    equipped: true, item: { id: name, name, quantity: 1 }, profile: catalog.find(p => p.name === name),
  }))
  const [mossberg, benelli, beretta] = namedAttacks({ ...hero({}), attacks: [] }, { size: 'medium' }, weapons)
  const pump = { damage: '2d8', damageType: 'Ballistic', critical: 20, rangeIncrementFeet: 30,
    rateOfFire: 'S', ammunition: '12-gauge', magazineType: 'internal', magazineCapacity: 6,
    weightLb: 7, size: 'Large', proficiency: 'Personal Firearms Proficiency' }
  expect(mossberg).toMatchObject(pump)
  expect(benelli).toMatchObject({ ...pump, name: 'Benelli M4' })
  expect(beretta).toMatchObject({ name: 'Beretta M3P', rateOfFire: 'S' })
})

test.each([[12, true, false], [13, false, false], [13, true, true]])(
  'CORE-17 Dead Aim requires Wisdom and Far Shot at creation and promotion (WIS %i, Far Shot %s, Core pp. 82–83, 102)',
  (WIS, farShot, eligible) => {
    const feats = farShot ? ['Far Shot'] : []
    const problem = startingFeatProblem({
      feats: [...feats, 'Dead Aim'].map(name => [name, 'Starting feat']),
      character: { species: 'Human', className: 'Strong', stats: { scores: { WIS }, level: 1, bab: 1 }, purchases: [] },
      featAllowed: () => true,
    })
    expect(problem === '').toBe(eligible)
    const sheet = hero({ WIS }, feats)
    const state = progressionState(sheet, progressionCatalog(sheet))
    const next = state.options.find(o => o.hero.name === 'Strong')
    const feat = previewFeats(sheet, state, next).general.find(f => f.name === 'Dead Aim')
    expect(feat.status).toBe(eligible ? 'available' : 'blocked')
  })

test.each([3, 4])('CORE-26 Investigator %i uses INT and waives only the melee nonlethal penalty from level 4 (Core pp. 59–60, 182–184)', levels => {
  const sheet = { ...hero({ INT: 16, DEX: 8 }), level: levels + 3,
    skills: [{ id: 'core.skill.disable-device', name: 'Disable Device', ranks: 4 }],
    classes: [{ name: 'Smart', levels: 3 }, { name: 'Investigator', levels }] }
  expect(characterSkills(sheet).find(skill => skill.name === 'Disable Device').ability).toBe('INT')
  const club = improvisedAttack(sheet, { size: 'medium' }, 'Medium')
  const rows = weapon => namedOptions(sheet, null, weapon, weapon.attackType, weapon.damage, { nonlethal: true }).attack
  const melee = rows(club)
  expect(melee).toContainEqual(['Improvised', -4])
  expect(melee).toContainEqual(levels === 4 ? ['Nonlethal Force', 0] : ['Nonlethal attack', -4])
  const shot = rows({ name: 'Pistol', weaponGroup: 'handgun', attackType: 'Ranged', damage: '2d6' })
  expect(shot.some(([label]) => label.startsWith('Nonlethal'))).toBe(false)
})
