// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { Concussion } from './views/concussion.jsx'
import { changeValue, click, render } from './test-dom.js'

function impact(total) {
  const root = render(<Concussion total={total} />)
  const field = name => root.querySelector('[name="' + name + '"]')
  const set = (name, value) => changeValue(field(name), String(value))
  return { root, field, set }
}

test('Concussion rifle · damage dealt sets push and Fortitude, GM confirms collision distance (Future pp. 73–74)', () => {
  const { root, field, set } = impact(19)
  expect(root.textContent).toContain('Push 15 ft directly away · Fortitude DC 19')
  expect(field('roll')).toBeNull()
  set('distance', 16)
  expect(root.textContent).toContain('0 to 15 ft')
  set('distance', 9)
  expect(root.textContent).toContain('No falling damage')
  set('distance', 10)
  expect(root.textContent).toContain('1d6')
  set('dealt', 5)
  expect(field('distance').value).toBe('')
  expect(root.textContent).toContain('Push 5 ft directly away · Fortitude DC 5')
  set('dealt', 4)
  expect(root.textContent).toContain('Push 0 ft directly away · Fortitude DC 4')
  expect(field('distance')).toBeNull()
  set('dealt', -1)
  expect(root.textContent).not.toContain('Fortitude')
})

test('Concussion rifle · Tumble reduces distance and Reflex DC, half damage rounds down (Core p. 215)', () => {
  const { root, field, set } = impact(20)
  set('distance', 20)
  expect(root.textContent).toContain('2d6')
  expect(root.textContent).toContain('Reflex DC 12')
  set('roll', 13)
  expect(root.textContent).toContain('2 to 12')
  set('roll', 9)
  expect(root.textContent).toContain('9 on failure, 4 on success')
  click(field('tumble'))
  expect(field('roll').value).toBe('')
  expect(root.textContent).toContain('1d6')
  expect(root.textContent).toContain('Reflex DC 11')
  set('distance', 10)
  expect(field('roll')).toBeNull()
})

test('Concussion rifle · gravity changes sides and caps only dice at twenty (FUTURE-54)', () => {
  const { root, field, set } = impact(225)
  set('distance', 220)
  for (const [gravity, sides] of [['Normal', 6], ['Low', 4], ['High', 8]]) {
    set('gravity', gravity)
    expect(root.textContent).toContain('20d' + sides)
    expect(root.textContent).toContain('Reflex DC 32')
    expect(field('roll').value).toBe('')
    set('roll', 20 * sides)
    expect(root.textContent).toContain(10 * sides + ' on success')
  }
})
