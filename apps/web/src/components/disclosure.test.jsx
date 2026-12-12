// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { click, render } from '../test-dom.js'
import { Disclosure } from './disclosure.jsx'

test('displays label and value and toggles with the summary', () => {
  const sheet = render(<Disclosure label="<Skill>" summary="+6" id="skill"><p>Details</p></Disclosure>)
  const details = sheet.querySelector('#skill')
  const summary = details.querySelector('summary')
  expect(summary.querySelector('span').textContent).toBe('<Skill>')
  expect(summary.querySelector('strong').textContent).toBe('+6')
  click(summary)
  expect(details.open).toBe(true)
  expect(details.querySelector('button')).toBeNull()
  click(summary)
  expect(details.open).toBe(false)
})
