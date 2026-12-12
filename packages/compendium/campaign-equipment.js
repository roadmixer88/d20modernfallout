import { inventoryProfiles } from './inventory-profiles.js'
import { availability } from './setting-reference.js'
import { settingProfiles } from './setting-profiles.js'

export { findCampaignConsumable } from './inventory-profiles.js'

const profiles = inventoryProfiles()
const catalog = [...profiles, ...settingProfiles(profiles), ...availability]
const byId = new Map(catalog.map(item => [item.id, item]))

export function listCampaignEquipment() {
  return structuredClone(catalog)
}

export function findCampaignEquipment(id) {
  return structuredClone(byId.get(id))
}
