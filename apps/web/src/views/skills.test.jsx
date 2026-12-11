// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Skills } from './skills.jsx'
import { skillCheck } from '../../../../packages/rules/skill-check.js'

test('exposes labeled search, filters and advancement rank caps', () => {
  const onSearch = vi.fn()
  const onFilter = vi.fn()
  const sheet = render(<Skills character={sampleCharacter} onSearch={onSearch} onFilter={onFilter} />)
  const [search, filter] = [...sheet.querySelectorAll('label')].map(label => label.control)
  changeValue(search, 'Search')
  changeValue(filter, 'armor')
  expect(onSearch).toHaveBeenCalledWith('Search')
  expect(onFilter).toHaveBeenCalledWith('armor')
  expect(sheet.textContent).toContain('Class 6 / Cross-class 3')
})

test('counts supplied effects once and explains typed effects excluded from the modifier', () => {
  expect(skillCheck({ ranks: 2, abilityMod: '+0', total: '+4', modifiers: [['Equipment', '+2']] },
    [{ source: 'Weather', amount: -1 }]).total).toBe('+3')

  const check = skillCheck({
    ranks: 1.5,
    abilityMod: '+0',
    modifiers: [
      { source: 'Training', amount: 2, type: 'competence' },
      { source: 'Practice', amount: 1, type: 'competence' },
      { source: 'Guide', amount: 3, type: 'circumstance', applies: false },
      { source: 'Injury', amount: -1, type: 'competence' },
    ],
  }, [{ source: 'Weather', amount: -1 }])
  expect(check.total).toBe('+1')
  expect(check.rows[1][1]).toContain('Another bonus of this type applies')
  expect(check.rows[2][1]).toContain('Does not apply to this check')
  expect(check.rows[3][1]).toBe('−1 · competence')
})

test('preserves fractional ranks and combines text search with training and armor flags', () => {
  const sheet = render(<Skills character={sampleCharacter} query="  SURVIVAL " />)
  expect(sheet.querySelector('summary strong').textContent).toBe('1.5 ranks · +1')
  expect(sheet.querySelector('[role="status"]').textContent).toBe('1 skill found.')
  render(<Skills character={sampleCharacter} filter="trained" />)
  expect([...sheet.querySelectorAll('summary span')].map(node => node.textContent)).toContain('Tumble')
  render(<Skills character={sampleCharacter} filter="armor" />)
  expect([...sheet.querySelectorAll('details')].find(row => row.querySelector('summary span').textContent === 'Tumble')
    .textContent).toContain('May apply')
  render(<Skills character={sampleCharacter} query="search" filter="trained" />)
  expect(sheet.textContent).toContain('No skills match.')
})
