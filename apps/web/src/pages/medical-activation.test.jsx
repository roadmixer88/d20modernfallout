// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { loadCharacter, saveCharacter, savedCharacters } from '../character-storage.js'
import { sampleCharacter } from '../sample.js'
import { CharacterSheet } from './test-sheet.jsx'

function choose(slug) {
  const root = render(<CharacterSheet loadCatalog={async () => []} />)
  click(root.querySelector('.situational summary'))
  changeValue(root.querySelector('[aria-label="Situational ability"]'), 'core.' + slug)
  return root.querySelector('.ability-form')
}

test.each([[10, 11, 5, false], [22, 24, 10, true]])('Defensive Roll at %i HP rejects non-threatening hits and checks massive damage in Overview', (hp, damage, after, massive) => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'fast', talents: [{ name: 'Defensive Roll' }],
    actionPoints: 2, hp })
  const form = choose('defensive-roll')
  const input = form.querySelector('input[type=number]')
  changeValue(input, '9')
  expect(form.querySelector('button:not(.inline-roll)').disabled).toBe(true)
  changeValue(input, String(damage))
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(form.querySelector('button:not(.inline-roll)'))
    const saved = loadCharacter(localStorage)
    expect(saved).toMatchObject({ hp: after, actionPoints: 1 })
    expect(saved.conditions.some(row => row.kind === 'massive-damage')).toBe(massive)
  } finally { random.mockRestore() }
})

test('a Field Medic operating from Overview saves healing and fatigue on the patient', () => {
  const ally = { ...sampleCharacter, created: true, id: 'ally', name: 'Kit', hp: 1 }
  saveCharacter(localStorage, ally)
  saveCharacter(localStorage, { ...ally, id: 'doc', name: 'Ash', hp: 22, level: 5,
    classes: [{ name: 'Field Medic', levels: 5 }], feats: [{ name: 'Surgery' }] })
  const form = choose('surgery')
  expect(form.textContent).toContain('Equipment and feat adjustment · -4')
  click(form.querySelector('input[type=checkbox]'))
  expect(form.textContent).toContain('Equipment and feat adjustment · 0')
  click(form.querySelector('input[type=radio]'))
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(form.querySelector('button:not(.inline-roll)'))
    expect(loadCharacter(localStorage).id).toBe('doc')
    expect(savedCharacters(localStorage)[0]).toMatchObject({ hp: 24, conditions: [{ kind: 'surgery' }, { kind: 'surgical-fatigue' }] })
    expect(form.querySelector('button:not(.inline-roll)').disabled).toBe(true)
  } finally { random.mockRestore() }
})
