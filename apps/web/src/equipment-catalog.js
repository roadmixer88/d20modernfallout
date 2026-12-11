export async function fetchEquipmentCatalog(signal) {
  const response = await fetch('/api/compendium/equipment', { signal })
  if (!response.ok) throw new Error('Equipment catalog request failed.')
  const { items } = await response.json()
  if (!Array.isArray(items) || !items.every(validItem) || new Set(items.map(item => item.id)).size !== items.length) {
    throw new Error('Equipment catalog returned invalid data.')
  }
  return items
}

function validItem(item) {
  return typeof item?.id === 'string' && item.id.trim()
    && typeof item.name === 'string' && item.name.trim()
    && (item.stockSources == null || Array.isArray(item.stockSources))
    && (item.recipe == null || Array.isArray(item.recipe.inputs))
    && (item.source?.pdfPages == null || Array.isArray(item.source.pdfPages))
}
