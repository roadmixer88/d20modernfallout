import { expect, test } from 'vitest'
import { classRollEffects } from '../../../packages/rules/class-effects.js'
import { damageReduction } from '../../../packages/rules/damage.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { progressionState } from '../../../packages/rules/advancement.js'
import { levelAwards } from '../../../packages/rules/level-awards.js'
import { levelUp } from '../../../packages/rules/level-up.js'
import { skillTotals } from './skill-totals.js'
import { sampleCharacter } from './sample.js'

const catalog = progressionCatalog(sampleCharacter, listCampaignRules())
const skill = { id: 'core.skill.repair', name: 'Repair', ability: 'INT', abilityMod: '+2', ranks: 3 }

// Core PDF p. 49 and Fallout PDF pp. 23, 30–31.
test('class effects use the strongest competence and damage reduction', () => {
  const sheet = { ...sampleCharacter, classes: [{ name: 'Knight', levels: 2 }],
    skillModifiers: { [skill.id]: [{ source: 'Occupation competence bonus', amount: 1 }] } }
  const totals = skillTotals(sheet, skill)
  expect(totals.check.total).toBe('+7')
  expect(totals.entries).toHaveLength(1)
  const ghoul = { classes: [{ name: 'Glowing One', levels: 8 }] }
  expect(damageReduction(ghoul, { dr: 2 }, true)).toBe(4)
  expect(damageReduction(ghoul, { dr: 6 }, true)).toBe(6)
})

// Fallout PDF p. 40. Apply the effective Wisdom increase to talent choices and skills only.
test('Guided by Ancestors adds a Cool Under Pressure choice without changing sheet Wisdom', () => {
  const sheet = { ...sampleCharacter, level: 6, classes: [{ name: 'Chieftain', levels: 2 }, { name: 'Dedicated', levels: 4 }],
    talents: [{ name: 'Skill Emphasis' }, { name: 'Aware' }] }
  const state = progressionState(sheet, catalog)
  const option = state.options.find(o => o.hero.name === 'Dedicated')
  const awards = levelAwards(sheet, state, option, { talent: { id: 'core.talent.cool-under-pressure' } })
  expect(awards.slots[0].count).toBe(4)
  expect(sheet.abilities.find(a => a.key === 'WIS').score).toBe(10)
})

// Core PDF pp. 166–169. The saved feat and class grant refer to the same selection.
test('a matching focus applies once and specialization upgrades replace earlier values', () => {
  const sheet = { feats: [{ name: 'Weapon Focus', option: 'Club' }],
    specialAbilities: ['Weapon Focus', 'Weapon Specialization', 'Greater Weapon Specialization']
      .map(name => ({ name, option: 'Club' })) }
  expect(classRollEffects(sheet, 'club')).toEqual({
    attack: [['Weapon Focus', 1]], damage: [['Greater Weapon Specialization', 4]],
  })
  expect(classRollEffects(sheet, 'Other')).toEqual({ attack: [], damage: [] })
})

// Core PDF pp. 177–178. Permanent Intelligence increases feed Smart Defense.
test('Field Scientist grants Smart Defense at entry', () => {
  const sheet = { ...sampleCharacter, xp: 6000,
    skills: ['Craft (chemical)', 'Knowledge (technology)', 'Research'].map(name => ({ name, ranks: 6 })) }
  const draft = { classId: 'core.class.field-scientist', increase: 'STR', hpRoll: 2, profession: 0,
    purchases: { 'core.skill.repair': 7, 'core.skill.search': 2 } }
  const result = levelUp(sheet, catalog, draft)
  expect(result.errors).toEqual([])
  const state = progressionState(sheet, catalog)
  const delta = state.options.find(o => o.hero.id === draft.classId).projected.defense - state.current.defense
  expect(result.character.play.find(([name]) => name === 'Defense')[1]).toBe(15 + delta + 2)
})
