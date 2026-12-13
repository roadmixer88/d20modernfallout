// @vitest-environment jsdom
import React, { act } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { parseEquipment, serializeEquipment } from '../custom-equipment.js'
import { CustomEquipmentDialog } from './custom-equipment-dialog.jsx'

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  }
})

const weapon = { stockUnit: 'weapon', kind: 'firearm', name: 'Sunbeam', damage: '1d6', magazineCapacity: 3 }
const armor = { stockUnit: 'armor', kind: 'armor', name: 'Cloud suit', category: 'powered',
  equipmentBonus: 4, nonproficientBonus: 1, dr: 2, armorPenalty: -1, maxDexBonus: 0, strengthBonus: 2 }

function open(kind, item) {
  const onSave = vi.fn(() => ({ ok: true }))
  const onClose = vi.fn()
  const catalog = { items: [{ ...weapon, id: 'sun' }, { ...armor, id: 'cloud' }] }
  const page = render(<CustomEquipmentDialog {...{ kind, item, onSave, onClose, catalog }} parseImport={parseEquipment} />)
  return {
    page, onSave, onClose,
    set: (field, value) => changeValue(page.querySelector(`[name="${field}"]`), value),
    save: () => click(page.querySelector('[type=submit]')),
  }
}

test('copies only same-kind catalog stats, keeps a fractional weight and stays open on a save error', () => {
  const { page, onSave, set, save } = open('weapon')
  const select = page.querySelector('select')
  expect([...select.options].map(option => option.value)).toEqual(['', 'sun'])
  changeValue(select, 'sun')
  set('name', 'Moonbeam')
  set('weightLb', '0.25')
  onSave.mockReturnValueOnce({ ok: false, message: 'Invalid damage.' })
  save()
  expect(page.querySelector('[role=alert]').textContent).toBe('Invalid damage.')
  expect(page.querySelector('dialog').open).toBe(true)
  save()
  expect(onSave).toHaveBeenLastCalledWith({ ...weapon, name: 'Moonbeam', weightLb: 0.25 })
  expect(page.querySelector('dialog').open).toBe(false)
})

test('blank melee draft omits unknown weight and ranged stats', () => {
  const { set, save, onSave } = open('weapon')
  set('name', 'Spark')
  set('kind', 'melee')
  set('damage', '1d4')
  save()
  expect(onSave).toHaveBeenCalledWith({ stockUnit: 'weapon', kind: 'melee', name: 'Spark', damage: '1d4' })
})

test('reviews JSON before saving, recovers from wrong kind and preserves zeros', async () => {
  const { page, onSave, set, save } = open('armor')
  const file = page.querySelector('[type=file]')
  async function upload(profile) {
    Object.defineProperty(file, 'files', { configurable: true, value: [{ text: async () => serializeEquipment(profile) }] })
    await act(async () => file.dispatchEvent(new Event('change', { bubbles: true })))
  }
  await upload(weapon)
  expect(page.querySelector('[role=alert]').textContent).toMatch(/armor/)
  await upload(armor)
  expect(page.querySelector('[role=alert]')).toBeNull()
  expect(onSave).not.toHaveBeenCalled()
  set('weightLb', '0')
  save()
  expect(onSave).toHaveBeenCalledWith({ ...armor, proficiency: 'Armor Proficiency (powered)', weightLb: 0 })
})

test('editing starts from the stored definition and cancel discards changes', () => {
  const { page, onSave, set } = open('armor', { customEquipment: armor })
  expect(page.querySelector('[name=name]').value).toBe(armor.name)
  set('category', 'medium')
  expect(page.querySelector('[name=proficiency]').value).toBe('Armor Proficiency (medium)')
  click(page.querySelector('.creation-option-header button'))
  expect(onSave).not.toHaveBeenCalled()
  expect(armor.category).toBe('powered')
})
