import { loadEquipmentCatalog } from './equipment-catalog.js'

export { findCampaignConsumable } from './inventory-profiles.js'

const { items: catalog, byId } = loadEquipmentCatalog()

export function listCampaignEquipment() {
  return structuredClone(catalog)
}

export function findCampaignEquipment(id) {
  return structuredClone(byId.get(id))
}
