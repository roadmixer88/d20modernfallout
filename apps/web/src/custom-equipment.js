import { serializeEquipment } from '../../../packages/compendium/custom-equipment.js'
export { customEquipment, parseEquipment, serializeEquipment } from '../../../packages/compendium/custom-equipment.js'

export function downloadEquipment(profile) {
  const url = URL.createObjectURL(new Blob([serializeEquipment(profile)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = (profile.name.replace(/[^a-z0-9_-]+/gi, '-').slice(0, 80) || 'equipment') + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
