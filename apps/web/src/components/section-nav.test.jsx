// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { sections } from '../sample.js'
import { SectionNav } from './section-nav.jsx'

test('offers all six sections on desktop and mobile and exposes the active section', () => {
  const onNavigate = vi.fn()
  const nav = render(<SectionNav active="skills" onNavigate={onNavigate} />)
  const buttons = [...nav.querySelectorAll('button')]
  const select = nav.querySelector('label').control
  expect(buttons.map(button => button.textContent)).toEqual(Object.values(sections))
  expect([...select.options].map(option => option.value)).toEqual(Object.keys(sections))
  expect(select.value).toBe('skills')
  expect(nav.querySelector('[aria-current="page"]').textContent).toBe('Skills')
  click(buttons[2])
  expect(onNavigate).toHaveBeenCalledWith('combat')
  changeValue(select, 'gear')
  expect(onNavigate).toHaveBeenCalledWith('gear', 'section')
})
