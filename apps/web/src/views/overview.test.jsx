// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Overview } from './overview.jsx'

test('puts play stats before previews, shows temporary score controls and links to full sections', () => {
  const onNavigate = vi.fn()
  const onPreviewSearch = vi.fn()
  const sheet = render(<Overview character={{ ...sampleCharacter, temporary: { STR: 16 } }}
    onNavigate={onNavigate} onPreviewSearch={onPreviewSearch} />)
  const mainPanel = sheet.querySelector('section')
  expect(mainPanel.nextElementSibling.tagName).toBe('ASIDE')
  expect(mainPanel.querySelector('#edit-hp').value).toBe('18')
  expect(mainPanel.querySelectorAll('[id^="edit-temporary-"]')).toHaveLength(6)
  expect(mainPanel.querySelector('.abilities strong').textContent).toBe('14 (+2) · Temp 16')
  expect(mainPanel.querySelector('#edit-actionPoints').value).toBe('4')
  const previews = sheet.querySelector('aside')
  const links = [...previews.querySelectorAll('.text-button')]
  expect(links.map(button => button.textContent)).toEqual(['View all skills', 'View attacks', 'View armor', 'View inventory'])
  click(links[2])
  expect(onNavigate).toHaveBeenCalledWith('combat', 'armor')
  changeValue(previews.querySelector('input'), '  Search ')
  click(previews.querySelector('[type="submit"]'))
  expect(onPreviewSearch).toHaveBeenCalledWith('  Search ')
})
