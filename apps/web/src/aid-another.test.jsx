// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { saveCharacter, loadCharacter, savedCharacters } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { aidBonus } from '../../../packages/rules/allegiances.js'
import { pendingAttack } from '../../../packages/rules/injury-recovery.js'

const hero = { ...sampleCharacter, created: true, id: 'helper', name: 'Reed' }
const load = () => loadCharacter(localStorage)
async function open(actor = hero) {
  saveCharacter(localStorage, actor)
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'combat'))
  click(root.querySelector('.special-attacks > summary'))
  const view = root.querySelector('.aid-another')
  click(view.querySelector('summary'))
  const field = name => view.querySelector('[name="' + name + '"]')
  const button = text => [...root.querySelectorAll('button')].find(b => b.textContent === text)
  const roll = view.querySelector('button')
  expect(roll.disabled).toBe(true)
  changeValue(field('opponent'), 'Guard')
  changeValue(field('ally'), 'Robin')
  expect(roll.disabled).toBe(true)
  click(field('position'))
  return { root, view, field, roll, button }
}

test('Melee Aid Another · Defense 10 exactly, one-use bonus, opponent and benefit stay scoped (Core p. 149)', async () => {
  const { roll, view, field, button } = await open({ ...hero, conditions: [
    { id: 'support', kind: 'ability', duration: 'roll', name: 'Support',
      effects: [{ target: 'attack.melee.roll', op: 'add', value: 1 }] },
  ] })
  expect(roll.textContent).toContain('+5')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.2)
  try {
    click(roll)
    expect(load().conditions).toEqual([])
    expect(view.textContent).toContain('10 vs Defense 10')
    expect(button('Attack +2')).toBeDefined()
    changeValue(field('opponent'), 'Other')
    expect(roll.disabled).toBe(true)
    click(button('Defense +2'))
    expect(view.textContent).toContain('Robin gets +2 circumstance to Defense against Guard on their next turn')
    expect(button('Attack +2')).toBeUndefined()
    expect(button('Spend 1 AP')).toBeUndefined()
    expect(roll.textContent).toContain('+4')
  } finally { random.mockRestore() }
})

test('Melee Aid Another · spend AP on a miss and preserve the disabled action across reload', async () => {
  const { roll, view, button } = await open({ ...hero, hp: 0 })
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.2).mockReturnValue(.99)
  try {
    click(roll)
    expect(view.textContent).toContain('9 vs Defense 10 · Miss')
    expect(pendingAttack(load())).toBe(true)
    click(button('Spend 1 AP'))
    expect(load().actionPoints).toBe(3)
    click(button('Attack +2'))
    expect(view.textContent).toContain('Robin gets +2 circumstance to attack against Guard')
    expect(roll.disabled).toBe(true)
    const reloaded = render(<CharacterSheet key="reload" />)
    await act(async () => changeValue(reloaded.querySelector('#section'), 'combat'))
    expect(reloaded.querySelector('.aid-another').textContent).toContain('Finish the pending attack')
    expect(reloaded.querySelector('.aid-another').textContent).not.toContain('Robin gets')
  } finally { random.mockRestore() }
})

test('Melee Aid Another · choosing a prior benefit leaves a newer attack open for AP', async () => {
  const { root, roll, view, button } = await open()
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.5).mockReturnValue(0)
  try {
    click(roll)
    click(root.querySelector('[aria-label="Roll Melee attack"]'))
    click(button('Attack +2'))
    expect(view.textContent).toContain('Robin gets +2')
    expect(button('Spend 1 AP')).toBeDefined()
  } finally { random.mockRestore() }
})

test('Melee Aid Another · shared Oathbound replaces the base once and adds each Improved Aid talent (Future p. 14, Core p. 29)', async () => {
  const actor = { ...hero, allegiances: ['Town'], feats: [{ name: 'Oathbound', option: 'Town' }],
    talents: [{ name: 'Improved Aid Another' }, { name: 'Improved Aid Another', id: 'core.talent.improved-aid-another' }] }
  expect(aidBonus({ ...actor, allegiances: [] }, true)).toBe(4)
  saveCharacter(localStorage, { ...hero, id: 'ally', name: 'Taylor', allegiances: ['town'] })
  saveCharacter(localStorage, { ...hero, id: 'outsider', name: 'Val', allegiances: [] })
  const { field, roll, button, view } = await open(actor)
  expect(roll.textContent).toContain('+4 on success')
  click(field('shared'))
  expect(roll.textContent).toContain('+5 on success')
  changeValue(field('recipient'), 'outsider')
  expect(field('shared')).toBeNull()
  expect(roll.textContent).toContain('+4 on success')
  changeValue(field('recipient'), 'ally')
  click(field('position'))
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(roll)
    click(button('Attack +5'))
    expect(view.textContent).toContain('Taylor gets +5 circumstance to attack against Guard')
    expect(savedCharacters(localStorage).find(row => row.id === 'ally').conditions ?? []).toEqual([])
  } finally { random.mockRestore() }
})
