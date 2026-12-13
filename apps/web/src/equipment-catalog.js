import { fetchCatalog } from './catalog.js'

export function fetchEquipmentCatalog(signal) {
  return fetchCatalog('/api/compendium/equipment', signal, validItem)
}

const units = {
  armor: ['armor'], firearm: ['weapon', 'item'], melee: ['weapon', 'item'], chem: ['finished-dose'],
  ammunition: ['item'], tool: ['item', 'reference'], clothing: ['item'], supply: ['item'],
  explosive: ['item'], vehicle: ['reference'], implant: ['reference'], availability: ['reference'],
}

function text(value) {
  return typeof value === 'string' && value.trim()
}

function validItem(item) {
  return text(item?.id) && text(item.name) && text(item.kind) && Object.hasOwn(units, item.kind)
    && units[item.kind].includes(item.stockUnit)
    && (!item.id.startsWith('homebrew.') || (['weapon', 'armor'].includes(item.stockUnit)
      && (item.weightLb == null || Number.isFinite(item.weightLb) && item.weightLb >= 0)
      && (item.ammunition == null || text(item.ammunition))))
    && (item.magazineCapacity == null || Number.isInteger(item.magazineCapacity) && item.magazineCapacity > 0)
    && (item.kind !== 'armor' || text(item.category) && Number.isFinite(item.equipmentBonus) && Number.isFinite(item.dr))
    && (item.kind !== 'chem' || text(item.effect))
    && [item.source?.file, item.source?.section, item.family, item.proficiency, item.action, item.description,
      item.size, item.rateOfFire, item.type, item.withdrawal, item.special, item.crash?.description, item.repeatUse]
      .every(value => value == null || text(value))
    && [item.price, item.progressLevel, item.maxDexBonus, item.armorPenalty, item.moveSilentlyPenalty, item.critical,
      item.ammunition, item.areaFeet, item.reflexDC, item.packQuantity, item.target, item.damage, item.dr]
      .every(value => value == null || Number.isFinite(value) || text(value))
    && (item.stockSources == null || Array.isArray(item.stockSources) && item.stockSources.every(text))
    && (item.recipe == null || Array.isArray(item.recipe.inputs) && item.recipe.inputs.every(text)
      && (item.recipe.source == null || text(item.recipe.source.file) && Array.isArray(item.recipe.source.pdfPages)
        && item.recipe.source.pdfPages.every(Number.isInteger)))
    && (item.source?.pdfPages == null || Array.isArray(item.source.pdfPages) && item.source.pdfPages.every(Number.isInteger))
}
