// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Combat } from './combat.jsx'

test('shows attack contributions, equipment targets and armor proficiency', () => {
  const sheet = render(<Combat character={sampleCharacter} />)
  expect(sheet.querySelector('.stats dt').textContent).toBe('Base Attack Bonus')
  expect(sheet.querySelector('.stats dd').textContent).toBe('+2')
  expect(sheet.querySelector('#equipment-club summary span').textContent).toBe('Club')
  const armor = sheet.querySelector('#equipment-jacket')
  const proficiency = [...armor.querySelectorAll('dt')].find(label => label.textContent === 'Proficient')
  expect(proficiency.nextElementSibling.textContent).toBe('Yes')
  render(<Combat character={{ ...sampleCharacter, attacks: [] }} />)
  expect(sheet.querySelector('#attacks').nextElementSibling.textContent).toBe('None recorded.')
})
