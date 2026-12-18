import { incompleteLoad, itemWeight, unitWeight } from './carrying.js'

// Campaign carrying rules. Capacity and cargo outside this inventory come from the table.
export function carrierLoad(items, capacity, other) {
  const limit = unitWeight(capacity)
  let total = unitWeight(other)
  if (limit === null || total === null) return
  let unknown = 0
  for (const item of items) {
    if (item.carryStatus !== 'stored' || item.quantity === 0) continue
    const weight = itemWeight(item)
    if (weight === null || incompleteLoad(item)) unknown++
    if (weight !== null) total += weight * (item.quantity ?? 1)
  }
  if (!Number.isFinite(total)) return
  // Avoid treating 0.1 + 0.2 as an overload at 0.3 lb.
  total = Number(total.toPrecision(15))
  const remaining = Number((limit - total).toPrecision(15))
  return { total, unknown, remaining: unknown && remaining >= 0 ? null : remaining }
}
