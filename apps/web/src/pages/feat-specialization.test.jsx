// @vitest-environment jsdom
import React, { useState } from 'react'
import { beforeEach, expect, test } from 'vitest'
import { render, click, changeValue } from '../test-dom.js'
import { creationContext, initialDraft } from '../character-creation.js'
import { StartingChoices } from './starting-choices.jsx'

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function (value = '') {
      this.returnValue = value
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  }
})

function Wizard({ initial }) {
  const [draft, set] = useState({ ...initialDraft, className: 'Strong', traits: ['Good Natured'], ...initial })
  return <StartingChoices draft={draft} context={creationContext(draft)} update={patch => set({ ...draft, ...patch })} />
}

function open(initial = {}) {
  const page = render(<Wizard initial={initial} />)
  const dialog = () => page.querySelector('dialog')
  const openExchange = () => click(page.querySelector('.exchange-slot button'))
  const select = name => dialog().querySelector('[aria-label="' + name + '"]')
  const apply = () => dialog().querySelector('.creation-primary')
  const specialize = () => click(dialog().querySelector('.feat-specialize'))
  return { page, dialog, openExchange, select, apply, specialize }
}

// Fallout PDF p. 15 and Core PDF pp. 81–83.
test('Good Natured exchanges stay in one dialog, enforce distinct picks and support restoring the class grant', () => {
  const { page, dialog, openExchange, select, apply, specialize } = open({ featOne: 'Gearhead' })
  const grants = page.querySelector('[aria-label="Granted and occupation feats"]')
  openExchange()
  expect(select('Keep Simple Weapons Proficiency').checked).toBe(true)
  expect(select('Gearhead').disabled).toBe(true)
  click(select('Builder'))
  specialize()
  expect(page.querySelectorAll('dialog')).toHaveLength(1)
  click(select('Craft Chemical'))
  expect(apply().disabled).toBe(true)
  click(select('Craft Electronic'))
  expect(select('Craft Structural').disabled).toBe(true)
  click(apply())
  expect(grants.textContent.toLowerCase()).toContain('builder (craft chemical, craft electronic)')
  openExchange()
  specialize()
  expect(select('Craft Electronic').checked).toBe(true)
  click(select('Craft Electronic'))
  click(select('Craft Structural'))
  click(dialog().querySelector('.creation-option-header button'))
  expect(grants.textContent.toLowerCase()).toContain('electronic')
  openExchange()
  click(select('Keep Simple Weapons Proficiency'))
  click(apply())
  expect(grants.textContent).toContain('Simple Weapons Proficiency')
})

test('search preserves selections, excludes specialties already taken, and Back keeps staged choices', () => {
  const { page, dialog, select, specialize, apply } = open({ featOne: 'Educated (Knowledge Art, Knowledge Business)' })
  click(page.querySelectorAll('.creation-feat-slot button')[1])
  click(select('Educated'))
  specialize()
  expect(select('Knowledge Art')).toBeNull()
  const search = dialog().querySelector('input[type=search]')
  expect(document.activeElement).toBe(search)
  changeValue(search, 'history')
  click(select('Knowledge History'))
  changeValue(search, 'tactics')
  click(select('Knowledge Tactics'))
  expect(dialog().textContent).toContain('Knowledge History, Knowledge Tactics')
  click(dialog().querySelector('.feat-buttons button'))
  expect(select('Educated').checked).toBe(true)
  click(apply())
  expect(page.querySelectorAll('.creation-feat-slot')[1].textContent).toContain('Educated (Knowledge History, Knowledge Tactics)')
})

test('single-choice specializations are searchable radios and can be replaced without a second dialog', () => {
  const { page, dialog, select, specialize, apply } = open()
  click(page.querySelector('.creation-feat-slot button'))
  click(select('Weapon Focus'))
  specialize()
  expect(apply().disabled).toBe(true)
  changeValue(dialog().querySelector('input[type=search]'), 'grapple')
  expect(select('Grapple').type).toBe('radio')
  click(select('Grapple'))
  click(apply())
  expect(page.querySelector('.creation-feat-slot').textContent).toContain('Weapon Focus (Grapple)')
})
