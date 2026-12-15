// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Campaign } from './campaign.jsx'

test('shows allegiances, literacy status and editable notes', () => {
  const sheet = render(<Campaign character={{
    ...sampleCharacter,
    languages: [...sampleCharacter.languages, { name: 'Sample language', literate: false }, { name: 'Other language' }],
    notes: 'Keep <tag>',
  }} />)
  expect([...sheet.querySelectorAll('li')].map(node => node.textContent)).toEqual([
    'Settlement council', 'English · Reads and writes', 'Sample language · Speaks only', 'Other language · Literacy not recorded',
  ])
  expect(sheet.querySelector('#edit-notes').value).toBe('Keep <tag>')
  expect(sheet.querySelector('tag')).toBeNull()
})
