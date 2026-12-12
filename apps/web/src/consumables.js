import { findCampaignConsumable, inventoryProfiles } from '../../../packages/compendium/inventory-profiles.js'
import { signedModifier } from '../../../packages/rules/skill-check.js'

export const consumableTargets = {
  'ability.strength.score': 'Strength score', 'ability.dexterity.score': 'Dexterity score',
  'ability.constitution.score': 'Constitution score', 'ability.intelligence.score': 'Intelligence score',
  'ability.wisdom.score': 'Wisdom score', 'ability.charisma.score': 'Charisma score',
  'save.fortitude': 'Fortitude', 'save.reflex': 'Reflex', 'save.will': 'Will', 'defense.total': 'Defense',
}

const published = inventoryProfiles().filter(item => ['finished-dose', 'consumable'].includes(item.stockUnit))

export function consumableProfiles(catalog = []) {
  return [...new Map([...published, ...catalog.filter(item =>
    ['finished-dose', 'consumable'].includes(item.stockUnit),
  )].map(item => [item.id, item])).values()]
}

export function consumableProfile(item, profiles) {
  if (item.stockType && item.stockType !== 'consumable') return null
  if (item.catalogId) {
    if (item.stockUnit === 'item') {
      const supply = findCampaignConsumable({ name: item.name }, profiles)
      return supply?.kind === 'supply' ? supply : null
    }
    return profiles.find(profile => profile.id === item.catalogId)
  }
  if (item.stockType !== 'consumable') return findCampaignConsumable(item, profiles)
  const { effectTarget, effectAmount, note } = item
  const hasModifier = Object.hasOwn(consumableTargets, effectTarget) && Number.isSafeInteger(effectAmount) && effectAmount !== 0
  const details = hasModifier ? `${signedModifier(effectAmount)} ${consumableTargets[effectTarget]}` : ''
  return {
    id: `inventory:${item.id}`, name: item.name,
    effect: [details, note].filter(Boolean).join(' · ') || 'Used one unit.',
    activeEffects: hasModifier ? [{ op: 'add', target: effectTarget, value: effectAmount }] : [],
  }
}
