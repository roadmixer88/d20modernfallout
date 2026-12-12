const stockTypes = new Set(['ingredient', 'SEC', 'MFC', 'ammunition', 'consumable'])

function wholeNumber(value) {
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) value = Number(value)
  return Number.isSafeInteger(value) && value >= 0 ? value : undefined
}

export function prepareInventoryRow(fields, existing) {
  const name = existing?.catalogId || existing?.equipment ? existing.name : fields.name ?? existing?.name
  const quantity = wholeNumber(fields.quantity ?? existing?.quantity ?? 1)
  const capacity = existing?.capacity ?? wholeNumber(fields.capacity)
  const loaded = capacity === undefined ? undefined : wholeNumber(fields.loaded ?? existing?.loaded ?? 0)
  if (typeof name !== 'string' || !name.trim()) return { message: 'Enter an item name.' }
  if (quantity === undefined) return { message: 'Enter a nonnegative whole quantity.' }
  if (capacity !== undefined && quantity !== 1) return { message: 'Track firearms with a magazine one per row.' }
  if (capacity !== undefined && (loaded === undefined || loaded > capacity)) {
    return { message: `Enter a whole loaded count from 0 to ${capacity}.` }
  }

  const row = { ...existing, name: name.trim(), quantity }
  for (const key of ['weight', 'note']) {
    if (typeof fields[key] === 'string') row[key] = fields[key].trim()
  }
  if (!existing && typeof fields.catalogId === 'string' && fields.catalogId) row.catalogId = fields.catalogId
  if (!existing && row.catalogId && ['finished-dose', 'weapon', 'armor', 'consumable', 'item'].includes(fields.stockUnit)) {
    row.stockUnit = fields.stockUnit
  }
  if (!existing && (row.catalogId || capacity !== undefined) && typeof fields.ammunition === 'string') {
    row.ammunition = fields.ammunition
  }
  if (!row.catalogId && 'stockType' in fields) {
    delete row.stockType
    if (stockTypes.has(fields.stockType)) row.stockType = fields.stockType
  }
  if (!row.catalogId && 'effectTarget' in fields) {
    delete row.effectTarget
    delete row.effectAmount
    if (row.stockType === 'consumable' && typeof fields.effectTarget === 'string' && fields.effectTarget) {
      const amount = Number(fields.effectAmount)
      if (!Number.isSafeInteger(amount) || amount === 0) return { message: 'Enter a nonzero whole modifier.' }
      Object.assign(row, { effectTarget: fields.effectTarget, effectAmount: amount })
    }
  }
  if (capacity !== undefined) Object.assign(row, { capacity, loaded })
  return { row }
}

// A dose stack belongs to one formulation. Never merge by display name.
export function combineDoses(rows) {
  const inventory = []
  const stacks = new Map()
  for (const row of rows) {
    if (row.stockUnit !== 'finished-dose' || !row.catalogId || row.capacity != null || row.stockType) {
      inventory.push(row)
      continue
    }
    const index = stacks.get(row.catalogId)
    if (index === undefined) {
      stacks.set(row.catalogId, inventory.length)
      inventory.push(row)
      continue
    }
    const existing = inventory[index]
    const quantity = existing.quantity + row.quantity
    if (!Number.isSafeInteger(quantity)) return null
    inventory[index] = { ...existing, quantity }
  }
  return inventory
}

export function restoreInventory(saved, fallback) {
  const rows = Array.isArray(saved) ? saved : fallback
  const ids = new Set()
  const restored = rows.flatMap((entry, index) => {
    if (!entry || typeof entry !== 'object') return []
    const { row } = prepareInventoryRow(entry)
    if (!row) return []
    let id = typeof entry.id === 'string' && entry.id.trim() ? entry.id : `legacy-${index}`
    while (ids.has(id)) id += '-copy'
    ids.add(id)
    return [{ ...row, id, ...(typeof entry.equipment === 'string' && { equipment: entry.equipment }) }]
  })
  return combineDoses(restored) ?? restored
}

export function carriedWeight(inventory) {
  const breakdown = []
  let total = 0
  let unknown = false
  for (const item of inventory) {
    if (!item.quantity) continue
    const unit = /^(\d+(?:\.\d+)?)\s*lb\.?$/i.exec(item.weight ?? '')
    const weight = unit && Number(unit[1]) * item.quantity
    if (weight === null || !Number.isFinite(weight)) {
      unknown = true
      breakdown.push([item.name, 'Not recorded', item.id])
      continue
    }
    total += weight
    breakdown.push([item.name, formatWeight(weight), item.id])
  }
  const value = unknown ? (total ? `${formatWeight(total)} known` : 'Not recorded') : formatWeight(total)
  return ['Carried weight', value, breakdown.length ? breakdown : undefined]
}

function formatWeight(weight) {
  return `${weight.toLocaleString('en-US', { maximumFractionDigits: 6 })} lb`
}
