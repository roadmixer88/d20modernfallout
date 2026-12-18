// @vitest-environment jsdom
import React, { useState } from 'react'
import { expect, test } from 'vitest'
import { click, render, changeValue } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { progressionCatalog } from '../../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../../packages/compendium/campaign-rules.js'
import { progressionState } from '../../../../packages/rules/advancement.js'
import { levelTraining } from '../../../../packages/rules/level-training.js'
import { LevelTraining } from './level-training.jsx'
import { characterSkills } from '../../../../packages/compendium/skills.js'

const state = progressionState(sampleCharacter, progressionCatalog(sampleCharacter, listCampaignRules()))
const choose = name => state.options.find(o => o.hero.name === name)
const strong = choose('Strong')

test('the offline Skills tab keeps unpurchased advanced class skills', () => {
  const { skills } = levelTraining(sampleCharacter, state, choose('Soldier'), 7, { 'core.skill.climb': 7 })
  const sheet = characterSkills({ ...sampleCharacter, skills })
  for (const name of ['Drive', 'Listen', 'Spot', 'Intimidate']) {
    expect(sheet.find(skill => skill.name === name)?.classContext).toContain('Soldier')
  }
})

// Core Rulebook PDF pp. 19, 41–42.
test('a previous class raises the cap while all ranks cost one point', () => {
  const result = levelTraining(sampleCharacter, state, strong, 5,
    { 'core.skill.search': 3, 'core.skill.survival': 1, 'core.skill.jump': 1 })
  expect(result.errors).toEqual([])
  expect(result.rows.find(row => row.name === 'Search')).toMatchObject({ before: 4, cost: 1, cap: 7 })
  expect(result.skills).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'Search', ranks: 7, total: '+9' }),
    expect.objectContaining({ name: 'Survival', ranks: 3, total: '+3' }),
    expect.objectContaining({ name: 'Jump', ranks: 1, purchasedRanks: 1 }),
  ]))
  expect(result.rows.find(row => row.name === 'Survival')).toMatchObject({
    classContext: 'Cross-class', before: 2, cost: 1, cap: 3.5, ranks: 3,
  })
  expect(sampleCharacter.skills[0].ranks).toBe(4)
  const advanced = levelTraining(sampleCharacter, state, choose('Soldier'), 1, { 'core.skill.knowledge-tactics': 1 })
  expect(advanced.errors).toEqual([])
  expect(advanced.rows.find(row => row.name === 'Knowledge (tactics)')).toMatchObject({ cost: 1, cap: 7, ranks: 1 })
})

// Fallout d20 Rules PDF pp. 8–13, 21–22.
test('keeps grants and permanent class skills, unlocks later training and rejects unavailable skills', () => {
  const character = { ...sampleCharacter, species: 'Human', background: 'Wastelander',
    talents: [{ name: 'Smarty Pants 1', option: 'Hide' }],
    skills: [{ name: 'Survival', ranks: 3, grantedRanks: 3 }, { name: 'Balance', classContext: 'Class skill (occupation)', ranks: 0 }] }
  const result = levelTraining(character, state, strong, 4,
    { 'core.skill.hide': 1, 'core.skill.balance': 1, 'core.skill.drive': 2 })
  expect(result.errors).toEqual([])
  expect(result.skills).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'Hide', ranks: 1, classContext: 'Class skill (Smarty Pants)' }),
    expect.objectContaining({ name: 'Balance', ranks: 1 }),
    expect.objectContaining({ name: 'Survival', ranks: 3, grantedRanks: 3 }),
  ]))
  const deathclaw = levelTraining({ ...character, species: 'Deathclaw' }, state, strong, 1, { 'core.skill.drive': 1 })
  expect(deathclaw.errors).toContain('Remove unavailable skill purchases.')
  for (const points of [0, -1, 0.5, 1, 2, '1', null]) {
    expect(levelTraining(character, state, strong, 1, { 'core.skill.survival': points }).errors.length).toBeGreaterThan(0)
  }
})

test('rank dialog stages, applies and cancels changes without spending beyond budget', () => {
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true }
  HTMLDialogElement.prototype.close ??= function (value = '') {
    this.returnValue = value
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
  function Editor() {
    const [purchases, setPurchases] = useState({})
    return <LevelTraining character={sampleCharacter} state={state} option={strong}
      budget={5} purchases={purchases} onChange={setPurchases} />
  }
  const page = render(<Editor />)
  const button = name => [...page.querySelectorAll('button')].find(b => b.textContent === name)
  const find = name => page.querySelector('[aria-label="' + name + '"]')
  click(button('Allocate skills'))
  changeValue(find('Jump purchased ranks'), '5')
  expect(find('Spend one point on Search').disabled).toBe(true)
  click(button('Apply ranks'))
  expect(page.textContent).toContain('5 of 5 skill points spent')
  click(button('Edit ranks'))
  click(find('Refund one point from Jump'))
  click(button('Cancel'))
  expect(page.textContent).toContain('5 of 5 skill points spent')
  expect(document.activeElement).toBe(button('Edit ranks'))
})
