// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { carrying } from '../../../packages/rules/carrying.js'
import { movementPlan } from '../../../packages/rules/movement.js'

const hero = { ...sampleCharacter, id: 'runner', created: true, feats: [], inventory: [], conditions: [] }

test('Movement review · withdrawal, visibility, endurance and arrivals in Combat', () => {
  saveCharacter(localStorage, hero)
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.movement-plan')
  click(panel.querySelector('summary'))
  expect(panel.textContent).toContain('Withdraw up to 60 ft')
  expect(panel.textContent).toContain('Only leaving the starting square')
  expect(panel.textContent).toContain('Run straight up to 120 ft')
  expect(panel.textContent).toContain('Roll initiative on entry, with Bruisers last')
  click(panel.querySelector('[type=checkbox]'))
  expect(panel.textContent).toContain('Move 15 ft')
  expect(panel.textContent).toContain('Withdraw up to 30 ft')
  const rounds = panel.querySelector('[type=number]')
  changeValue(rounds, '11')
  expect(panel.textContent).toContain('Rounds before checks · 1')
  changeValue(rounds, '12')
  expect(panel.textContent).toContain('Constitution DC 10')
  changeValue(rounds, '13')
  expect(panel.textContent).toContain('Constitution DC 11')
  const grid = panel.querySelector('.grid-distance')
  const [straight, diagonal, limited, obstacle] = grid.querySelectorAll('input')
  changeValue(diagonal, '2')
  expect(grid.textContent).toContain('15 ft · Within charge distance')
  changeValue(straight, '1')
  click(limited)
  expect(grid.textContent).toContain('20 ft · Cannot charge')
  click(limited)
  click(obstacle)
  expect(grid.textContent).toContain('20 ft · Cannot charge')
  changeValue(straight, '-1')
  expect(grid.textContent).toContain('nonnegative whole steps')
})

test('Movement review · Run, Blind-Fight, armor and encumbrance limits', () => {
  const runner = { ...hero, feats: [{ name: 'Run' }, { name: 'Blind-Fight' }] }
  const armor = { category: 'heavy', speedFeet: 20 }
  expect(movementPlan(runner)).toMatchObject({ move: 30, run: 150 })
  expect(movementPlan(runner, armor, true)).toMatchObject({ move: 15, run: 60, double: 30 })
  expect(movementPlan(hero, armor)).toMatchObject({ move: 20, run: 60, quarter: 5 })
  const max = carrying(hero).thresholds[2]
  const loaded = weight => movementPlan({ ...hero, inventory: [{ weight, quantity: 1 }] })
  expect(loaded(max)).toMatchObject({ move: 15, run: 45 })
  expect(loaded(max * 2).speed).toBe(5)
  expect(loaded(max * 2).run).toBeUndefined()
  expect(loaded(max * 2 + 1).speed).toBe(0)
})

test('Movement review · fatigue, exhaustion and disabled actions limit running (Core 141–143)', () => {
  const fatigued = { kind: 'ability', group: 'fatigue', exhaustion: true, name: 'Fatigued', effects: [] }
  const plan = row => movementPlan({ ...hero, conditions: [row] }, null, false, 15)
  expect(plan(fatigued)).toMatchObject({ move: 30, fatigued: true })
  expect(plan(fatigued).check).toBeUndefined()
  expect(plan({ group: 'exhausted' })).toMatchObject({ move: 15, fatigued: true })
  expect(plan({ kind: 'custom', active: false, group: 'fatigue' }).run).toBe(120)
  const panel = (key, changes) => {
    saveCharacter(localStorage, { ...hero, ...changes })
    const root = render(<CharacterSheet key={key} />)
    changeValue(root.querySelector('#section'), 'combat')
    return root.querySelector('.movement-plan')
  }
  const surgery = panel(1, { conditions: [{ id: 's', kind: 'surgical-fatigue', name: 'Surgical fatigue', effects: [] }] })
  expect(surgery.textContent).toContain('prevents running and charging')
  expect(surgery.querySelector('[role=status]').textContent).toContain('Withdraw up to 60 ft')
  expect(surgery.querySelector('[name=elapsedRun]')).toBeNull()
  expect(surgery.querySelector('.grid-distance').textContent).not.toContain('Apply +2')
  const disabled = panel(2, { hp: 0 })
  expect(disabled.textContent).toContain('No full-round actions')
  expect(disabled.textContent).not.toMatch(/Run straight|Withdraw up to/)
})
