import { purchaseCosts } from '../compendium/purchase-costs.js'

// Core PDF p. 205. Use the first listed cost that covers the whole value.
export function valuation(dollars) {
  if (typeof dollars !== 'string' || !/^\d+(?:\.\d+)?$/.test(dollars)) return
  const [whole, fraction = ''] = dollars.split('.')
  const ceiling = Number(whole) + Number(/[1-9]/.test(fraction))
  const index = purchaseCosts.findIndex(price => price >= ceiling)
  if (index < 0) return { aboveTable: true }
  return { price: purchaseCosts[index], dc: index + 2 }
}
