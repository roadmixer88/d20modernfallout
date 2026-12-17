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

test('Defensive Roll applies HP and AP once and rejects a non-threatening hit in Overview', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'fast', talents: [{ name: 'Defensive Roll' }],
    actionPoints: 2, hp: 10 })
  const form = choose('defensive-roll')
  const input = form.querySelector('input[type=number]')
  changeValue(input, '9')
  expect(form.querySelector('button').disabled).toBe(true)
  changeValue(input, '11')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(form.querySelector('button'))
    expect(loadCharacter(localStorage)).toMatchObject({ hp: 5, actionPoints: 1 })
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
    click(form.querySelector('button'))
    expect(loadCharacter(localStorage).id).toBe('doc')
    expect(savedCharacters(localStorage)[0]).toMatchObject({ hp: 24, conditions: [{ kind: 'surgery' }, { kind: 'surgical-fatigue' }] })
    expect(form.querySelector('button').disabled).toBe(true)
  } finally { random.mockRestore() }
})
