// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { characterSkills } from '../../../packages/compendium/skills.js'
import { carrying } from '../../../packages/rules/carrying.js'
import { checkModifier } from '../../../packages/rules/dice.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { equipmentLoadout } from './equipment.js'
import { defenseTotal } from './defense.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { skillTotals } from './skill-totals.js'
import { changeValue, click, render } from './test-dom.js'

test.each([true, false])('Improvised shield · Defense, touch, skills and storage with armor %s', async worn => {
  const suit = { name: 'Coat', stockUnit: 'armor', kind: 'armor', category: 'light', dr: 0,
    equipmentBonus: 4, nonproficientBonus: 2, weightLb: 1, armorPenalty: -3 }
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'shield', species: 'Human',
    inventory: worn ? [{ id: 'coat', customEquipment: suit, quantity: 1 }] : [],
    equipped: { armorId: worn ? 'coat' : null }, armor: [], feats: [], skills: [], conditions: [] })
  const root = render(<CharacterSheet key="gear" />)
  const gear = () => act(async () => changeValue(root.querySelector('#section'), 'gear'))
  await gear()
  function stats() {
    const sheet = loadCharacter(localStorage)
    const armor = equipmentLoadout(sheet).activeArmor
    const stat = sheet.play.find(row => row[0] === 'Defense')
    const skill = characterSkills(sheet).find(s => s.name === 'Hide')
    return { defense: defenseTotal(sheet, stat, armor)[1], touch: defenseTotal(sheet, stat, armor, { touch: true })[1],
      weight: carrying(sheet, armor).weight, hide: Number(skillTotals(sheet, skill, armor).check.total) }
  }
  const base = stats()
  click([...root.querySelectorAll('button')].find(b => b.textContent.includes('Record acquired improvised shield')))
  const open = () => click(root.querySelector('[name=shieldHeld]').closest('details').querySelector('summary'))
  open()
  click(root.querySelector('[name=shieldHeld]'))
  const saved = loadCharacter(localStorage)
  const ride = characterSkills(saved).find(skill => skill.name === 'Ride')
  const { check, fastMount } = skillTotals(saved, ride, equipmentLoadout(saved).activeArmor)
  expect(checkModifier(fastMount.total)).toBe(checkModifier(check.total) - (worn ? 4 : 1))
  const held = { touch: base.touch, weight: base.weight + 7, hide: base.hide - 1 }
  expect(stats()).toEqual({ ...held, defense: base.defense + 1 })
  click(root.querySelector('[name=shieldProficient]'))
  render(<CharacterSheet key="reload" />)
  expect(stats()).toEqual({ ...held, defense: base.defense + 2 })
  await gear()
  open()
  const status = root.querySelector('[aria-label="Carry status for Improvised shield"]')
  changeValue(status, 'stored')
  expect(stats()).toEqual(base)
  changeValue(status, 'carried')
  expect(root.querySelector('[name=shieldHeld]').checked).toBe(false)
  expect(root.querySelector('[name=shieldProficient]').checked).toBe(true)
})
