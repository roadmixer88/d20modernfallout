import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { findCampaignEquipment, listCampaignEquipment } from '../../../../packages/compendium/campaign-equipment.js'
import { findCampaignRule, listCampaignRules } from '../../../../packages/compendium/campaign-rules.js'
import { prepareInventoryRow, restoreInventory } from '../character-inventory.js'
import { EquipmentDetails } from './equipment-catalog.jsx'
import { RuleDetails } from './rules-compendium.jsx'
import { relatedRules } from '../../../../packages/compendium/related-rules.js'

test('related rules are reversible and restricted to the published selection', () => {
  const rules = listCampaignRules()
  const links = relatedRules(rules)
  for (const item of rules) {
    const others = links.get(item.id)
    expect(others.length, item.id).toBeGreaterThan(0)
    expect(new Set(others).size).toBe(others.length)
    expect(others).not.toContain(item)
    for (const other of others) expect(links.get(other.id)).toContain(item)
  }
  expect(links.get('core.power.darkvision').map(r => r.id)).toContain('future.trait.mutation-darkvision')
  expect(links.has('core.spell.darkvision')).toBe(false)
  expect(links.get('past.rule.explorer-bonus-feat').map(r => r.id)).toEqual(['past.class.explorer'])
  const subset = rules.filter(r => r.id === 'core.power.darkvision')
  expect(relatedRules(subset).get('core.power.darkvision')).toEqual([])
})

test('renders each campaign rule with stable lookup, applicability and provenance', () => {
  const rules = listCampaignRules()
  expect(new Set(rules.map(item => item.id)).size).toBe(rules.length)
  for (const rule of rules) {
    expect(findCampaignRule(rule.id), rule.id).toEqual(rule)
    const html = renderToStaticMarkup(<RuleDetails item={rule} />)
    expect(html, rule.id).toContain('Applicability')
    expect(html, rule.id).toContain('Source ·')
    expect(html, rule.id).not.toMatch(/\[object Object\]|undefined|NaN|\.md\)/)
    if (!rule.id.startsWith('campaign.')) expect(rule.source.pdfPages.length, rule.id).toBeGreaterThan(0)
  }
})

test('publishes campaign chapters with resolved rules and excludes standalone adjudications', () => {
  const rules = listCampaignRules()
  const count = kind => rules.filter(rule => rule.kind === kind).length
  expect(count('adjudication')).toBe(0)
  expect(rules.some(rule => rule.id.startsWith('campaign.ruling.'))).toBe(false)
  expect(count('availability')).toBe(17)
  expect(count('encounter')).toBe(26)
  expect(count('character-options')).toBe(14)
  expect(count('species')).toBe(4)
  expect(count('class')).toBe(52)
  expect(rules.some(rule => rule.name.includes('Structured data to reconcile'))).toBe(false)
  expect(findCampaignRule('campaign.ruling.drugs-04')).toBeUndefined()
  expect(findCampaignEquipment('drugs.drug.psycho').effect).toContain('minimum 0')
  expect(rules.filter(rule => rule.kind === 'psionic-power').every(rule =>
    rule.name !== 'Aura Sight' && rule.eligibility === 'progression-gated')).toBe(true)
})

test('renders all equipment references and round trips every inventory profile', () => {
  const equipment = listCampaignEquipment()
  expect(new Set(equipment.map(item => item.id)).size).toBe(equipment.length)
  for (const item of equipment) {
    expect(findCampaignEquipment(item.id)).toEqual(item)
    const html = renderToStaticMarkup(<EquipmentDetails item={item} />)
    if (item.id.startsWith('homebrew.')) {
      expect(item.source.file, item.id).toBe('GM-approved homebrew')
      expect(html, item.id).toContain('<p class="source">GM-approved homebrew')
    } else {
      expect(html, item.id).not.toMatch(/\[object Object\]|undefined|NaN|\.md\)/)
      expect(html, item.id).toContain('PDF p')
    }
    if (item.stockUnit === 'reference') continue
    const { row } = prepareInventoryRow({
      catalogId: item.id, name: item.name, stockUnit: item.stockUnit,
      quantity: item.magazineCapacity ? 1 : 2, capacity: item.magazineCapacity, ammunition: item.ammunition,
    })
    expect(row, item.id).toBeDefined()
    expect(restoreInventory([{ ...row, id: 'test' }], [])).toEqual([{ ...row, id: 'test' }])
  }
})
