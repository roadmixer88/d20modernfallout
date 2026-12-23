// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'

test.each([true, false])('Nonlethal review · Constitution threshold, AP and no HP loss, spend %s', spend => {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.nonlethal')
  click(panel.querySelector('summary'))
  const field = panel.querySelector('input')
  changeValue(field, '11')
  expect(panel.textContent).toContain('Below Constitution')
  changeValue(field, '12')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.45)
  try {
    click(panel.querySelector('button:not(.inline-roll)'))
    expect(panel.textContent).toContain('Failure')
    if (spend) click([...root.querySelectorAll('button')].find(b => b.textContent === 'Spend 1 AP'))
    else {
      const radiation = root.querySelector('[name=radiationDamage]')
      changeValue(radiation, '1')
      click(radiation.form.querySelector('button'))
      expect(panel.textContent).toContain('Constitution 12')
      const restore = root.querySelector('[name=radiationDamage]')
      changeValue(restore, '0')
      click(restore.form.querySelector('button'))
      click(root.querySelector('.initiative-order button'))
      expect(panel.textContent).toContain('Failure')
      expect(panel.textContent).not.toContain('Apply any action point')
    }
    click(panel.querySelector('button:not(.inline-roll)'))
    expect(panel.textContent).toContain(spend ? 'Dazed for 1 round' : 'Unconscious for 3 rounds')
    expect(loadCharacter(localStorage).hp).toBe(18)
  } finally {
    random.mockRestore()
  }
})
