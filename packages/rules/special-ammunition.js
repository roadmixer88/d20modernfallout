import { needles, nano, materials } from '../compendium/special-ammunition.js'
import { featCount } from './passives.js'

function count(value) {
  if (/^\d+$/.test(value) && Number.isSafeInteger(Number(value))) return Number(value)
}

// A table aid for a separately tracked magazine. Never deduct inventory here.
export function needlePlan(character, { model, loaded, poison, burst }) {
  const weapon = needles.find(row => row.weapon === model)
  const rounds = count(loaded)
  if (!weapon || rounds == null || rounds > parseInt(weapon.magazine, 10)) return
  if (poison) return { blocked: 'Poison jams the coil. Resolve the jam with the GM.' }
  if (burst && !featCount(character, 'Burst Fire')) return { blocked: 'Burst Fire feat required.' }
  const cost = burst ? 5 : 10
  if (rounds < cost) return { blocked: 'Reload before firing.' }
  const damage = burst ? weapon.damage.replace(/^2d/, '4d') : weapon.damage
  const area = model === 'Needle pistol' ? '5 ft square' : 'Confirm rifle area with the GM'
  return { cost, remaining: rounds - cost, damage, area: burst ? 'One target' : area }
}

export function nanoPlan({ purchase, setting, weapon }) {
  const base = count(purchase)
  const material = materials.find(row => row.setting === setting)
  if (!['handgun', 'longarm'].includes(weapon) || !material || base == null) return
  const dc = base + nano.purchaseDCModifier
  if (Number.isSafeInteger(dc)) return { dc, damage: material.damagePerRound }
}
