// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { craftReserve, crafts, workshops, partsCost, workshopStep, wealthBonus } from '../../../packages/rules/workshop.js'

const hero = { ...sampleCharacter, id: 'builder', created: true, species: 'Human', level: 7, xp: 21500,
  classes: [{ name: 'Smart', levels: 7 }], feats: workshops.map(name => ({ name })),
  skills: [...crafts, 'Repair', 'Knowledge (earth and life sciences)'].map(name => ({ name, ranks: 10, ability: 'INT', abilityMod: '+2' })),
  saves: sampleCharacter.saves.map(row => row[0] === 'Wealth' ? ['Wealth', '+16'] : row) }
const plan = { type: 'plan', name: 'Servo', feat: workshops[1], pl: 6, access: true, bonus: 2,
  skill: crafts[1], dc: 15, purchase: 12, improvement: 'Weapon damage', hours: 5 }
const craft = { type: 'craft', modifier: 12, targets: ['skill.check'], waited: true }
const buy = { type: 'purchase' }
const fixed = n => () => n

test.each([[1, 18], [2, 20], [3, 25]])('Mastercrafter grade %i shows separate costs and reloads the project (Future p. 13)', (bonus, dc) => {
  saveCharacter(localStorage, hero)
  function open(key) {
    const root = render(<CharacterSheet key={key} />)
    changeValue(root.querySelector('#section'), 'skills')
    return root.querySelector('.workshop')
  }
  const view = open('plan')
  click(view.querySelector('summary'))
  const fields = view.querySelector('form').elements
  changeValue(fields.namedItem('feat'), 'Mastercrafter')
  for (const [key, value] of Object.entries({ name: 'Servo', pl: 4, dc: 15, purchase: 12, hours: 5, bonus })) {
    changeValue(fields.namedItem(key), String(value))
  }
  expect(fields.namedItem('bonus').selectedOptions[0].textContent)
    .toBe('+' + bonus + ' · ' + bonus * 250 + ' XP')
  expect(view.querySelector('output').textContent).toBe('Craft DC +' + (dc - 15) + ' · Purchase DC +' + bonus)
  click(view.querySelector('button'))
  const project = open('reload').textContent
  expect(project).toContain('Craft (electronic) DC ' + dc + ' · 10 hours')
  expect(project).toContain('Purchase DC ' + (12 + bonus))
  expect(project).toContain(bonus * 250 + ' XP before the first check')
  expect(loadCharacter(localStorage).xp).toBe(hero.xp)
})

test('Workshop Craft Cybernetics · GM access, two DC 30 checks, 24-hour retry and paid components survive reload (Future p. 13)', () => {
  saveCharacter(localStorage, hero)
  function open(key) {
    const root = render(<CharacterSheet key={key} />)
    changeValue(root.querySelector('#section'), 'skills')
    return root.querySelector('.workshop')
  }
  let view = open('first')
  const input = name => view.querySelector('[name="' + name + '"]')
  const submit = () => click(view.querySelector('button'))
  changeValue(input('name'), 'Optics')
  changeValue(input('pl'), '6')
  changeValue(input('purchase'), '15')
  submit()
  expect(view.textContent).toContain('Confirm the PL 6')
  click(input('access'))
  submit()
  submit()
  expect(wealthBonus(loadCharacter(localStorage))).toBe(15)
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(input('waited'))
    random.mockReturnValueOnce(0)
    submit()
    view = open('reload')
    expect(view.textContent).toContain('Roll Craft (mechanical)')
    submit()
    expect(view.textContent).toContain('another 24 hours')
    click(input('waited'))
    submit()
    submit()
    expect(view.textContent).toContain('Optics completed')
    expect(wealthBonus(loadCharacter(localStorage))).toBe(15)
  } finally { random.mockRestore() }
})

test('Workshop Mastercrafter · level floor, prepaid XP and fresh materials on retry (Future p. 13)', () => {
  const initial = workshopStep(hero, plan).updated
  expect(initial.workshop.project).toMatchObject({ dc: 20, hours: 10, purchase: 14, xp: 500 })
  expect(workshopStep({ ...initial, xp: 21499 }, buy).error).toContain('21000')
  const first = workshopStep(initial, buy).updated
  const failed = workshopStep(first, craft, fixed(19)).updated
  expect(failed.xp).toBe(21000)
  expect(failed.workshop.project).toMatchObject({ paid: true, stage: 'purchase', name: 'Servo' })
  saveCharacter(localStorage, failed)
  const second = workshopStep(loadCharacter(localStorage), buy).updated
  const success = workshopStep(second, { ...craft, modifier: 10, take10: true }).updated
  const jinx = workshopStep(second, craft, spec => {
    spec.onNatural(1, true)
    return 20
  })
  expect(jinx.updated.workshop.message).toContain('Failed by Jinx')
  expect(success.workshop.message).toContain('+2 to Weapon damage')
  expect(success.xp).toBe(21000)
})

test('Workshop Mastercrafter · Engineer 5 halves time and spends only the confirmed reserve balance (Future pp. 21–22)', () => {
  const engineer = { ...hero, level: 10, xp: 45100, classes: [{ name: 'Engineer', levels: 5 }, { name: 'Smart', levels: 5 }] }
  expect(workshopStep(engineer, { ...plan, balance: 501 }).error).toBeTruthy()
  const project = workshopStep(engineer, { ...plan, balance: 450 }).updated
  expect(project.workshop.project.hours).toBe(5)
  const done = workshopStep(workshopStep(project, buy).updated, craft, fixed(20)).updated
  expect(done.xp).toBe(45050)
  expect(craftReserve(done).balance).toBe(0)
  expect(craftReserve({ ...project, level: 11 }).balance).toBe(0)
  expect(craftReserve({ ...project, level: 11, classes: [{ name: 'Engineer', levels: 6 }] }).balance).toBe(600)
})

test('Workshop Craft Cybernetics · ceiling and Wealth loss, failed purchase retry (Future p. 13, Core pp. 92–95)', () => {
  const cyber = { ...plan, feat: workshops[0], purchase: 32 }
  expect(workshopStep(hero, { ...cyber, pl: 8 }).error).toBeTruthy()
  const first = workshopStep(hero, cyber).updated
  const penalized = { ...first, conditions: [{ name: 'Penalty', effects: [
    { op: 'add', target: 'stat.wealth', value: -1 }, { op: 'add', target: 'roll.d20', value: -4 },
  ] }] }
  const attempt = workshopStep(penalized, { ...buy, take: 20 }, vi.fn()).updated
  expect(attempt.workshop.project.retry).toBe(true)
  expect(wealthBonus(attempt)).toBe(16)
  const failed = workshopStep(first, buy, fixed(31)).updated
  expect(wealthBonus(failed)).toBe(16)
  expect(workshopStep(failed, buy).error).toContain('shopping')
  const roll = vi.fn().mockReturnValue(7)
  const bought = workshopStep(failed, { ...buy, waited: true, take: 20 }, roll).updated
  expect(roll).toHaveBeenCalledWith(expect.objectContaining({ dice: '2d6' }))
  expect(wealthBonus(bought)).toBe(8)
})

test('Workshop Thrifty Mechanic · matching parts, expenditure floor and acquisition before retry (Apocalypse pp. 30, 60)', () => {
  expect(partsCost(hero, 'Repair', 'Simple')).toEqual({ dc: 10, cost: 1 })
  const first = workshopStep(hero, { ...plan, feat: workshops[2], skill: crafts[0], complexity: 'Complex' }).updated
  const attempt = { type: 'parts', count: 15 }
  expect(first.workshop.project.parts).toBe('Electrical')
  expect(workshopStep(first, { ...attempt, count: 7 }).error).toContain('8 matching')
  const failed = workshopStep(first, attempt, fixed(34)).updated
  expect(workshopStep(failed, attempt).error).toContain('another')
  const ready = workshopStep(failed, { ...attempt, count: 16 }, fixed(35)).updated
  expect(workshopStep(ready, craft, fixed(8)).updated.workshop.message).toContain('Deduct 8 electrical parts from stock. 8 left.')
})
