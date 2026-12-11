// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { render } from '../test-dom.js'
import { Breakdown, Total } from './totals.jsx'

test('distinguishes missing totals from zero and discloses contributions with supplied sources', () => {
  const sheet = render(<>
    <Total stat={['HP', null]} />
    <Total stat={['Action Points', 0]} />
    <Total stat={['Defense', 15, [['Equipment', '+1']]]} />
    <Breakdown rows={[]} source="Core example" />
  </>)
  expect([...sheet.querySelectorAll('.total strong')].map(node => node.textContent)).toEqual(['Not recorded', '0'])
  expect(sheet.querySelector('summary strong').textContent).toBe('15')
  expect(sheet.querySelector('dt').textContent).toBe('Equipment')
  expect(sheet.querySelector('dd').textContent).toBe('+1')
  expect(sheet.querySelector('details .source')).toBeNull()
  expect(sheet.querySelector('.source').textContent).toContain('Core example')
})
