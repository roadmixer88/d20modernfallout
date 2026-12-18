import { checkModifier } from './dice.js'

// Fallout PDF p. 22. Retain fractions for the GM to settle in local units.
// Multiplying a decimal string by an integer percentage adds two decimal places.
function quote(price, percent) {
  if (typeof price !== 'string' || !/^\d+(?:\.\d+)?$/.test(price)) return
  const [whole, fraction = ''] = price.split('.')
  const places = fraction.length + 2
  const digits = String(BigInt(whole + fraction) * BigInt(percent)).padStart(places + 1, '0')
  const remainder = digits.slice(-places).replace(/0+$/, '')
  return digits.slice(0, -places) + (remainder ? '.' + remainder : '')
}

export function barterQuote(price, buyer, seller) {
  const buy = checkModifier(buyer)
  const sell = checkModifier(seller)
  if (buy === null || sell === null || !Number.isSafeInteger(buy - sell)) return
  const margin = Math.abs(buy - sell)
  if (!margin) return { tie: true }
  const adjustment = Math.min(30, 10 + 5 * Math.floor(margin / 10))
  const amount = quote(price, 100 + (buy > sell ? -adjustment : adjustment))
  if (amount !== undefined) return { margin, adjustment, amount, winner: buy > sell ? 'Buyer' : 'Seller' }
}

// Apocalypse PDF p. 23. This replaces the opposed skill check.
export function merchantOffer(price, attitude) {
  const rates = { Indifferent: 200, Friendly: 150, Helpful: 100, Parity: 100 }
  if (Object.hasOwn(rates, attitude)) return quote(price, rates[attitude])
}

// Future, The Wasteland. Apply the optional opposed Diplomacy award once.
export function wealthTrade(first, second, diplomacy) {
  const a = checkModifier(first)
  const b = checkModifier(second)
  if (a === null || b === null) return
  const left = a + (diplomacy === 'first' ? 2 : 0)
  const right = b + (diplomacy === 'second' ? 2 : 0)
  if (!Number.isSafeInteger(left) || !Number.isSafeInteger(right)) return
  return { left, right, loser: left === right ? null : left < right ? 'First' : 'Second' }
}
