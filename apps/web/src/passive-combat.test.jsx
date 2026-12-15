// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { levelUp } from '../../../packages/rules/level-up.js'
import { applyDamage, damageReduction } from '../../../packages/rules/damage.js'
import { armorCheckPenalty, combatStrengthCheck } from '../../../packages/rules/passive-combat.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { buildCharacter, creationContext, initialDraft } from './character-creation.js'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { defenseTotal } from './defense.js'
import { equipmentLoadout } from './equipment.js'
import { sampleCharacter } from './sample.js'
import { click, render } from './test-dom.js'
import { CharacterSheet } from './pages/character-sheet.jsx'
import { Combat } from './views/combat.jsx'
import { QuickAttacks } from './views/quick-attacks.jsx'

const defense = sheet => defenseTotal(sheet, sheet.play.find(([label]) => label === 'Defense'), null)
const strong = { ...initialDraft, className: 'Strong', talent: 'Big Bully 1', background: 'Wastelander',
  buy: { STR: 15, DEX: 15, CON: 14, INT: 10, WIS: 12, CHA: 10 } }
const created = draft => buildCharacter(draft, creationContext(draft))

test('Dodger and Tough Hide each apply once on a loaded sheet, retaining named and custom bonuses (Fallout pp. 17, 20)', () => {
  const sheet = { ...sampleCharacter, created: true, id: 'legacy',
    feats: [{ name: 'Dodger' }, { name: 'Tough Hide' }],
    conditions: [{ kind: 'custom', name: 'Tough Hide', effects: [
      { op: 'add', target: 'defense.total', value: 7 },
      { op: 'add', target: 'stat.damage-reduction', value: 3 },
    ] }],
    play: [['Defense', 17, [['Base', 10], ['Dexterity', '+2'], ['Dodger', '+2'], ['House rule', '+3']]]],
  }
  saveCharacter(localStorage, sheet)
  const saved = loadCharacter(localStorage)
  const [, total, rows] = defense(saved)
  expect(total).toBe(24)
  expect(rows.filter(([source]) => source === 'Dodger')).toHaveLength(1)
  expect(rows.find(([source]) => source === 'Tough Hide')[1]).toBe('+7')
  expect(defense(saved)[1]).toBe(24)
  expect(saved.play).toEqual(sheet.play)
  expect(damageReduction(saved, null, true)).toBe(3)
  expect(damageReduction(saved, { dr: 4 }, true)).toBe(4)
})

test('a created character receives Dodger and Big Bully at the sheet entry point (Fallout pp. 17, 21)', () => {
  const draft = { ...strong, name: 'Ash', featOne: 'Dodger' }
  const hero = created(draft)
  expect(defense(hero)[1]).toBe(defense(created(strong))[1] + 2)
  expect(defense(hero)[1]).toBe(creationContext(draft).stats.defense)
  const withClub = { ...hero, inventory: [sampleCharacter.inventory[0]], equipped: { weaponIds: ['legacy-0'] } }
  saveCharacter(localStorage, withClub)
  const root = render(<CharacterSheet loadCatalog={async () => []} />)
  const action = name => root.querySelector('[aria-label="Roll Club ' + name + '"]')
  expect(action('attack').textContent).toBe('Attack +4')
  expect(action('damage').textContent).toBe('Damage 1d6+3')
  click(action('damage'))
  expect(root.querySelector('.roll-entry').textContent).toContain('Big Bully')
  expect(getAbilityCheck(hero, 'STR').modifier).toBe(2)
  const temporary = { ...hero, temporary: { STR: 16 } }
  expect(combatStrengthCheck(temporary, null, true).adjustment).toBe(0)
  expect(combatStrengthCheck(temporary).modifier).toBe(3)
  const advanced = { ...temporary, talents: [...hero.talents, { name: 'Big Bully 3' }], temporary: { STR: 16, INT: 6 } }
  expect(combatStrengthCheck(advanced).modifier).toBe(5)
  expect(getAbilityCheck(advanced, 'STR').modifier).toBe(3)
})

test('leveling into Improved Melee Smash raises both roll buttons by the tier difference (Core p. 22)', () => {
  const actor = { ...sampleCharacter, xp: 6000, talents: [{ name: 'Melee Smash' }] }
  const result = levelUp(actor, progressionCatalog(actor), {
    classId: 'core.class.strong-hero', increase: 'CON', talent: { id: 'core.talent.improved-melee-smash' },
    hpRoll: 4, purchases: { 'core.skill.climb': 5 }, profession: 3,
  })
  expect(result.errors).toEqual([])
  const onRoll = vi.fn()
  const root = render(<QuickAttacks character={actor} onRoll={onRoll} />)
  const damage = () => root.querySelector('[aria-label="Roll Club damage"]')
  expect(damage().textContent).toBe('Damage 1d6+3')
  render(<QuickAttacks character={result.character} onRoll={onRoll} />)
  expect(damage().textContent).toBe('Damage 1d6+4')
  click(damage())
  render(<Combat character={result.character} onRoll={onRoll} />)
  click(damage())
  expect(onRoll.mock.calls.map(([spec]) => spec.modifier)).toEqual([4, 4])
  expect(onRoll.mock.calls[0][0].rows).toContainEqual(['Melee Smash', 2])
})

test('physical DR uses the highest Tough Hero tier and strongest applicable flat source (Core p. 25)', () => {
  const hero = { hp: 20, talents: [1, 2, 3].map(tier => ({ name: 'Damage Reduction ' + tier + '/—' })) }
  expect(applyDamage(hero, null, 5, true).hp).toBe(18)
  expect(damageReduction(hero, { dr: 2 }, true)).toBe(3)
  expect(damageReduction(hero, { dr: 5 }, true)).toBe(5)
  expect(damageReduction(hero, null, 'energy')).toBe(0)
  expect(damageReduction(hero, null, false)).toBe(0)
  expect(damageReduction(hero, null, 'armor')).toBe(0)
})

test('Unhindered offsets up to two points of worn armor check penalty only (Future p. 21)', () => {
  const hero = { ...sampleCharacter, classes: [{ name: 'Dreadnought', levels: 1 }],
    inventory: [{ id: 'suit', name: 'Suit', customEquipment: {
      stockUnit: 'armor', category: 'powered', armorPenalty: -5,
    } }], equipped: { armorId: 'suit' } }
  expect(equipmentLoadout(hero).activeArmor).toMatchObject({ armorPenalty: -2, attackPenalty: -4, abilityScorePenalty: -4 })
  expect(armorCheckPenalty(hero, -1)).toBe(0)
  expect(armorCheckPenalty(hero, 0)).toBe(0)
  expect(armorCheckPenalty(sampleCharacter, -5)).toBe(-5)
})
