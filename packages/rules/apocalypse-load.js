// Apocalypse pp. 25–26. Charges include the shot currently in the weapon.
export const models = {
  'Dirty gun': { shots: 2, payloads: ['Debris', 'Irradiated debris'] },
  'Disc shooter': { shots: 0, payloads: ['Disk', 'Shuriken'] },
  'Rock launcher': { shots: 5, payloads: ['Rock'] },
  'Heavy rock launcher': { shots: 2, payloads: ['Rock'] },
  'Tire shredder': { shots: 1, payloads: ['Bolts'] },
}

function weight(value) {
  return Number.isFinite(value) && value >= 0 ? value : null
}

export function restoreLoad(row, state) {
  const rule = models[state?.model]
  if (!rule?.payloads || row.customEquipment?.name !== state.model || row.capacity !== 1 || row.quantity !== 1) return
  let charges = Number.isInteger(state.charges) && state.charges >= 0 && state.charges <= rule.shots ? state.charges : 0
  const payload = row.loaded === 1 && rule.payloads.includes(state.payload) && (!rule.shots || charges) ? state.payload : ''
  if (state.model === 'Tire shredder' && !payload) charges = 0
  row.loaded = Number(!!payload)
  row.apocalypse = { model: state.model, charges, payload,
    cartridgeWeight: charges ? weight(state.cartridgeWeight) : 0, payloadWeight: payload ? weight(state.payloadWeight) : 0,
    partialWeight: !!payload && state.partialWeight === true }
}

export function discharge(item) {
  const charges = Math.max(0, item.apocalypse.charges - 1)
  return { ...item, loaded: 0, apocalypse: { ...item.apocalypse, charges, payload: '', payloadWeight: 0,
    partialWeight: false, cartridgeWeight: charges ? item.apocalypse.cartridgeWeight : 0 } }
}
