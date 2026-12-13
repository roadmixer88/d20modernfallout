import { conditionActive, conditionTotal } from './conditions.js'

// Drugs in the Wasteland, PDF pp. 1–2 (DRUGS-04) and approved Med-X.
// Select a single reduction per hit. Internal HP damage bypasses armor.
export function damageReduction(character, activeArmor, physical) {
  const weapon = physical === true
  const energy = physical === 'energy'
  let reduction = 0
  if (weapon || energy || physical === 'armor') {
    // Fallout d20 Rules, PDF pp. 74–75, Tables 5-17 through 5-19.
    if (Number.isSafeInteger(activeArmor?.dr)) reduction = Math.max(0, activeArmor.dr)
    if (energy && activeArmor?.name === 'Tesla Armor') reduction = 10
  }
  for (const condition of character.conditions ?? []) {
    if (!conditionActive(condition)) continue
    for (const effect of condition.effects ?? []) {
      if (effect.target !== 'damageReduction' || !['add', 'set'].includes(effect.op) || !Number.isSafeInteger(effect.value)) continue
      if (effect.scope?.damageType === 'all' || (weapon && effect.scope?.against === 'physical weapon damage')) {
        reduction = Math.max(reduction, effect.value)
      }
    }
  }
  return Math.max(0, reduction + conditionTotal(character, 'stat.damage-reduction'))
}

function voodoo(dose) {
  return dose.sourceId === 'drugs.drug.voodoo' || dose.sourceId === 'drugs.drug.voodoo-plus'
    || dose.family === 'voodoo' || dose.families?.includes('voodoo')
}

export function activeTemporaryPools(character) {
  const pools = (character.conditions ?? []).filter(dose => Number.isSafeInteger(dose.temporaryHp) && dose.temporaryHp >= 0)
  const strongest = pools.filter(voodoo).reduce((best, dose) =>
    !best || best.temporaryHp < dose.temporaryHp ? dose : best, null)
  return pools.filter(dose => !voodoo(dose) || dose === strongest)
}

export function temporaryHitPoints(character) {
  return activeTemporaryPools(character).reduce((sum, pool) => sum + pool.temporaryHp, 0)
}

// Keep each expiration independent. Debiting both overlapping Voodoo doses
// prevents a spent point from reappearing when the larger dose ends.
export function spendTemporaryHp(conditions, id, amount) {
  const selected = conditions.find(dose => dose.id === id)
  if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(selected?.temporaryHp)) return conditions
  const spent = Math.min(amount, selected.temporaryHp)
  return conditions.map(dose => {
    if (dose !== selected && !(voodoo(selected) && voodoo(dose))) return dose
    if (!Number.isSafeInteger(dose.temporaryHp)) return dose
    return { ...dose, temporaryHp: Math.max(0, dose.temporaryHp - spent) }
  })
}

export function applyDamage(character, activeArmor, amount, physical) {
  let { hp, conditions = [] } = character
  if (!Number.isSafeInteger(amount) || amount <= 0) return { hp, conditions }
  let remaining = Math.max(0, amount - damageReduction(character, activeArmor, physical))
  for (const pool of activeTemporaryPools(character)) {
    if (!remaining) break
    const spent = Math.min(remaining, pool.temporaryHp)
    conditions = spendTemporaryHp(conditions, pool.id, spent)
    remaining -= spent
  }
  return { hp: hp - remaining, conditions }
}

// Core Rulebook, PDF pp. 395–396. This records the adjudicated Constitution
// damage separately from exposure, HP damage, and unrelated score changes.
export function radiationDamage(character) {
  const radiation = character.conditions?.find(condition => condition.kind === 'radiation')
  const value = radiation?.effects?.find(effect => effect.target === 'ability.constitution.score')?.value
  return Number.isSafeInteger(value) && value < 0 ? -value : 0
}

export function setRadiationDamage(character, amount) {
  const conditions = character.conditions ?? []
  if (!Number.isSafeInteger(amount) || amount < 0) return conditions
  const updated = conditions.filter(condition => condition.kind !== 'radiation')
  if (amount) updated.push({
    id: 'radiation', name: 'Radiation damage', kind: 'radiation',
    description: `−${amount} Constitution from radiation sickness.`,
    effects: [{ op: 'add', target: 'ability.constitution.score', value: -amount }],
  })
  return updated
}
