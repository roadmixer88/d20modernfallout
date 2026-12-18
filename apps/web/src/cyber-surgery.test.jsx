// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CyberSurgery } from './views/cyber-surgery.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { attachmentCapacity, surgeryCheck, surgeryTerms, surgicalActor, surgeryOutcome } from '../../../packages/rules/cyber-surgery.js'
import { activationCheck } from './ability-activation.js'

const actor = { ...sampleCharacter, created: true, id: 'surgeon', feats: [], inventory: [] }

test('Cybernetic surgery stacks kit and training penalties, including stored equipment (Future p. 13)', () => {
  const check = { modifier: 14, rows: [] }
  const kit = { name: 'Surgery kit', quantity: 1 }
  for (const [feats, penalty] of [[[], 8], [['Surgery'], 4], [['Surgery', 'Cybernetic Surgery'], 0]]) {
    const sheet = { ...actor, feats: feats.map(name => ({ name })) }
    const total = (inventory, clinic) => surgeryCheck(check, surgeryTerms({ ...sheet, inventory }, clinic).penalties).modifier
    expect(total([], false)).toBe(10 - penalty)
    expect(total([{ ...kit, carryStatus: 'stored' }], false)).toBe(10 - penalty)
    expect(total([kit], false)).toBe(14 - penalty)
    expect(total([], true)).toBe(14 - penalty)
  }
})

test('Cybernetic surgery applies Super Cybersurgeon once as competence (Future p. 33)', () => {
  const surgeon = { ...actor, classes: [{ name: 'Technosavant', levels: 7 }] }
  const total = hero => activationCheck(hero, { skill: 'treat-injury' }).modifier
  expect(total(surgicalActor(surgeon))).toBe(total(surgeon) + 4)
  expect(total(surgicalActor(surgicalActor(surgeon)))).toBe(total(surgeon) + 4)
})

test('Cybernetic surgery resolves fatigue and a single injury tier (Future pp. 13, 16, 193–194)', () => {
  for (const [total, fatigue] of [[20,24],[21,22],[29,6],[35,6]]) {
    expect(surgeryOutcome({ total })).toEqual({ success: true, fatigue, injury: null })
  }
  for (const [total, injury] of [[16,null],[15,'temporary Constitution damage'],[11,'temporary Constitution damage'],[10,'permanent Constitution drain']]) {
    expect(surgeryOutcome({ total })).toEqual({ success: false, fatigue: 24, injury })
  }
  expect(surgeryOutcome({ total: 10, immune: true }).injury).toBe('temporary Constitution damage')
  expect(surgeryOutcome({ unsurgical: true })).toEqual({ success: false, fatigue: null, injury: 'permanent Constitution drain' })
  expect(surgeryOutcome({ unsurgical: true, immune: true }).injury).toBe('temporary Constitution damage')
})

test('Cybernetic surgery rolls time, check and a single patient injury with updated roll totals', () => {
  const roll = vi.fn().mockReturnValueOnce(3).mockReturnValueOnce(15).mockReturnValueOnce(4)
  const root = render(<CyberSurgery character={actor} onRoll={roll} />)
  const button = label => [...root.querySelectorAll('button')].find(b => b.textContent === label)
  click(button('Roll cybernetic surgery'))
  expect(root.textContent).toContain('3 h · 15 vs DC 20 · Failure')
  click(button('Roll patient injury'))
  expect(root.textContent).toContain('4 temporary Constitution damage')
  expect(button('Roll patient injury')).toBeUndefined()
  expect(roll.mock.calls.map(([spec]) => spec.dice)).toEqual(['1d4','1d20','1d4'])
  expect(roll.mock.calls[1][0].targets).toContain('skill.treat-injury.check')
})

test('Cybernetic surgery counts repeated Cybertaker selections and saves only attachment count through Skills', () => {
  const hero = { ...actor, feats: [{ name: 'Cybertaker' },{ name: 'Cybertaker' }] }
  expect(attachmentCapacity(hero, 5)).toMatchObject({ extra: 2, limit: 4, excess: 1 })
  expect(attachmentCapacity(hero, -1).valid).toBe(false)
  saveCharacter(localStorage, hero)
  const root = render(<CharacterSheet />)
  const open = () => {
    changeValue(root.querySelector('#section'), 'skills')
    return [...root.querySelectorAll('details')].find(row => row.querySelector('summary')?.textContent.includes('Cybernetic surgery and attachments'))
  }
  const panel = open()
  changeValue(panel.querySelector('input[type=number]'), '5')
  click(panel.querySelector('button'))
  expect(loadCharacter(localStorage).cyberneticAttachments).toBe(5)
  render(<CharacterSheet key="reload" />)
  expect(open().textContent).toContain('Apply 1 negative level')
})
