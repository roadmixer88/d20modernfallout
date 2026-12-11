// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { click, render } from '../test-dom.js'
import { Disclosure } from './disclosure.jsx'

test('displays label text and value, closes and restores focus to the summary', () => {
  const sheet = render(<Disclosure label="<Skill>" summary="+6" id="skill"><p>Details</p></Disclosure>)
  const details = sheet.querySelector('#skill')
  const summary = details.querySelector('summary')
  expect(summary.querySelector('span').textContent).toBe('<Skill>')
  expect(summary.querySelector('strong').textContent).toBe('+6')
  details.open = true
  click(details.querySelector('button'))
  expect(details.open).toBe(false)
  expect(document.activeElement).toBe(summary)
})
