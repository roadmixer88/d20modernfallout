import gear from '../../rules/converted/future-player-gear-pl7-8.json' with { type: 'json' }

// Future Tables 3–7, 3–11 and 3–13. Keep these distinct from Fallout cells.
const table = number => gear.records.find(r => r.id.startsWith('future.table.table-3-' + number + '-')).rows
export const supplies = [
  { name: 'Power pack', quantity: 50, purchaseDC: 8 },
  table(13).find(r => r.name === 'Rail gun shards'),
]
export const pl7Firearms = table(11).filter(r => ['Plasma pistol', 'Plasma rifle', 'Rail gun'].includes(r.name)).map(r => ({
  ...r, kind: 'firearm', attackType: 'Ranged', progressLevel: 7, stockUnit: 'weapon', weightLb: r.weightPounds,
  proficiency: 'Personal Firearms Proficiency', weaponGroup: r.name === 'Plasma pistol' ? 'handgun' : 'longarm',
  magazineType: 'box', magazineCapacity: parseInt(r.magazine, 10),
  ammunition: supplies[Number(r.name === 'Rail gun')].name, source: 'Future pp. 73–74',
}))

function approved(value) {
  return value?.approved === true && typeof value.designation === 'string' && value.designation.trim()
}

export function firearmProfile(item) {
  if (approved(item?.pl7Weapon)) return pl7Firearms.find(p => p.name === item.pl7Weapon.model)
}

export function normalizePl7(fields, existing) {
  const item = existing ?? fields
  const value = item.pl7Weapon ?? item.pl7Supply
  const invalid = { message: 'Check the approved model, designation and ammunition.' }
  if (!approved(value) || (item.pl7Weapon && item.pl7Supply)) return invalid
  const tag = { model: value.model, designation: value.designation.trim(), approved: true }
  const row = { id: existing?.id, name: tag.model }
  if (item.pl7Weapon) {
    const profile = firearmProfile(item)
    const loaded = item.loaded ?? 0
    if (!profile || (item.quantity !== undefined && item.quantity !== 1) ||
        !Number.isInteger(loaded) || loaded < 0 || loaded > profile.magazineCapacity ||
        (loaded && !(typeof item.pl7SourceId === 'string' && item.pl7SourceId))) return invalid
    return { row: { ...row, pl7Weapon: tag, stockUnit: 'weapon', quantity: 1, weight: profile.weightLb + ' lb',
      capacity: profile.magazineCapacity, ammunition: profile.ammunition, loaded,
      ...(loaded && { pl7SourceId: item.pl7SourceId }) } }
  }
  const supply = supplies.find(p => p.name === tag.model)
  // Only a fresh acquisition can assume a full pack.
  const quantity = !item.id && item.quantity === undefined ? supply?.quantity : item.quantity
  if (!supply || !Number.isInteger(quantity) || quantity < 0 || quantity > supply.quantity) return invalid
  return { row: { ...row, pl7Supply: tag, stockType: 'ammunition', quantity } }
}
