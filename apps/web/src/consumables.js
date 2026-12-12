import { findCampaignConsumable, listCampaignEquipment } from '../../../packages/compendium/campaign-equipment.js'
import { signedModifier } from '../../../packages/rules/skill-check.js'

export const consumableTargets = {
  'ability.strength.score': 'Strength score', 'ability.dexterity.score': 'Dexterity score',
  'ability.constitution.score': 'Constitution score', 'ability.intelligence.score': 'Intelligence score',
  'ability.wisdom.score': 'Wisdom score', 'ability.charisma.score': 'Charisma score',
  'save.fortitude': 'Fortitude', 'save.reflex': 'Reflex', 'save.will': 'Will', 'defense.total': 'Defense',
}

const published = listCampaignEquipment().filter(item => ['finished-dose', 'consumable'].includes(item.stockUnit))

export function consumableProfiles(catalog = []) {
  return [...new Map([...published, ...catalog.filter(item =>
    ['finished-dose', 'consumable'].includes(item.stockUnit),
  )].map(item => [item.id, item])).values()]
}

export function consumableProfile(item, profiles) {
  if (item.stockType && item.stockType !== 'consumable') return null
  if (item.catalogId) return profiles.find(profile => profile.id === item.catalogId)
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

export function createCondition(profile, kind = 'consumable') {
  const withdrawal = kind === 'withdrawal'
  return {
    id: globalThis.crypto.randomUUID(), sourceId: profile.id, family: profile.family,
    name: withdrawal ? `${profile.name} withdrawal` : profile.name,
    kind, action: profile.conditionAction,
    description: withdrawal ? profile.withdrawal : profile.conditionText ?? profile.effect,
    durationMinutes: withdrawal ? profile.withdrawalDurationMinutes : profile.durationMinutes,
    durationText: withdrawal ? profile.withdrawalDuration : undefined,
    effects: (withdrawal ? profile.withdrawalEffects : profile.activeEffects) ?? [],
  }
}
