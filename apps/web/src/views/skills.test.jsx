// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Skills } from './skills.jsx'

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

test('preserves fractional ranks and combines text search with training and armor flags', () => {
  const sheet = render(<Skills character={sampleCharacter} query="  SURVIVAL " />)
  expect(sheet.querySelector('summary strong').textContent).toBe('1.5 ranks · +1.5')
  expect(sheet.querySelector('[role="status"]').textContent).toBe('1 skill found.')
  render(<Skills character={sampleCharacter} filter="trained" />)
  expect([...sheet.querySelectorAll('summary span')].map(node => node.textContent)).toEqual(['Tumble'])
  render(<Skills character={sampleCharacter} filter="armor" />)
  expect(sheet.querySelector('details').textContent).toContain('May apply')
  expect(sheet.querySelector('details').textContent).toContain('Cross-class')
  render(<Skills character={sampleCharacter} query="search" filter="trained" />)
  expect(sheet.textContent).toContain('No skills match.')
})
