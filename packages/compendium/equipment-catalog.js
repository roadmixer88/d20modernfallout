import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { equipmentName, equipmentNameKey as nameKey, reviewedEquipment } from './custom-equipment.js'
import { inventoryProfiles } from './inventory-profiles.js'
import { availability } from './setting-reference.js'
import { settingProfiles } from './setting-profiles.js'

const profiles = inventoryProfiles()
const builtIn = [...profiles, ...settingProfiles(profiles), ...availability]
export const customFile = resolve(import.meta.dirname, 'custom-equipment.json')

export { nameKey }

export function loadEquipmentCatalog(file = customFile, snapshot) {
  let entries
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(snapshot ?? readFileSync(file))
    entries = JSON.parse(text)
    if (!Array.isArray(entries)) throw new Error('Expected a JSON array of approved items.')
  } catch (error) {
    throw new Error(`${file}: ${error.message}`, { cause: error })
  }
  const byId = new Map(builtIn.map(item => [item.id, item]))
  const names = new Map()
  for (const item of builtIn) {
    for (const name of [item.name, equipmentName(item)]) names.set(nameKey(name), 'catalog entry ' + item.id)
  }
  const custom = entries.map((entry, index) => {
    try {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error('Expected an item object.')
      const { id, ...fields } = entry
      if (typeof id !== 'string' || !/^homebrew\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(id)) {
        throw new Error('Use a stable ID such as homebrew.armor.moon-shell.')
      }
      if (byId.has(id)) throw new Error(`Duplicate ID "${id}".`)
      const profile = reviewedEquipment(fields)
      const key = nameKey(profile.name)
      if (names.has(key)) throw new Error(`Duplicate name ${JSON.stringify(profile.name)} in ${names.get(key)}.`)
      const item = { id, ...profile, source: { file: 'GM-approved homebrew', section: id } }
      names.set(key, 'catalog entry ' + id)
      byId.set(id, item)
      return item
    } catch (error) {
      throw new Error(`${file}, entry ${index + 1}: ${error.message}`, { cause: error })
    }
  })
  return { items: [...builtIn, ...custom], byId, names, custom }
}
