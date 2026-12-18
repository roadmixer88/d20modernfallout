import { conditionActive, conditionRows } from './conditions.js'
import { featCount, hasMutation } from './passives.js'
import { toughReduction } from './passive-combat.js'
import { getAbilityCheck } from './ability-check.js'

const hasLevel = (hero, name, level) => hero.classes?.some(c => c.name === name && c.levels >= level)
const hasTalent = (hero, name) => hero.talents?.some(t => (t.name ?? t) === name)

// Core PDF pp. 24, 172 restrict the two Core abilities to light or no
// armor. Future PDF p. 26 has its own upgrade at the time of the award.
// Only effects normally allowing Reflex for half belong here. Defensive
// Roll is a separate AP action and never calls this function.
export function reflexDamage(character, armor, amount, success, area) {
  const light = !armor || armor.category === 'light'
  const fast = hasTalent(character, 'Evasion')
  const infiltrator = hasLevel(character, 'Infiltrator', 4)
  const explorer = hasLevel(character, 'Ruins Explorer', 8)
  const choice = character.specialAbilities?.find(f => f.id === 'future.rule.explorer-evasion')?.option
  const upgraded = explorer && (choice ? choice === 'Improved Evasion' : fast || infiltrator)
  if (explorer && (success || upgraded)) {
    return { damage: success ? 0 : Math.floor(amount / 2), source: upgraded ? 'Explorer’s Improved Evasion' : 'Explorer’s Evasion' }
  }
  if (light && infiltrator) return { damage: success ? 0 : Math.floor(amount / 2), source: 'Improved Evasion' }
  if (success && light && fast) return { damage: 0, source: 'Evasion' }
  // FALLOUT-25, Fallout PDF p. 18. Quarter the original area damage once.
  if (success && area && featCount(character, 'Hit the Deck')) {
    return { damage: Math.floor(amount / 4), source: 'Hit the Deck' }
  }
  return { damage: success ? Math.floor(amount / 2) : amount, source: success ? 'Reflex for half' : 'Full damage' }
}

// Core PDF pp. 133–134. Use the retained die after any reroll and the
// final total after action points.
export function saveSucceeded(entry, dc) {
  const natural = entry.roll.dice[0]
  return natural === 20 || (natural !== 1 && entry.result >= dc)
}

// Core PDF pp. 85, 142, 174 and Fallout PDF pp. 21, 30–31.
export function massiveDamageThreshold(character) {
  const { effectiveScore } = getAbilityCheck(character, 'CON')
  const immune = Boolean(hasLevel(character, 'Glowing One', 10))
  const rows = [['Constitution', effectiveScore]]
  const feats = featCount(character, 'Improved Damage Threshold')
  if (feats) rows.push(['Improved Damage Threshold', feats * 3])
  // Future PDF pp. 205–208. These change the threshold, never Constitution.
  if (hasMutation(character, 'Skeletal Reinforcement')) rows.push(['Skeletal Reinforcement', 3])
  if (character.drawbacks?.some(item => (item.name ?? item) === 'Brittle Bones')) rows.push(['Brittle Bones', -3])
  const tier = [3, 2, 1].find(n => hasTalent(character, 'Tough SOB ' + n))
  if (tier) rows.push(['Tough SOB ' + tier, [0, 1, 3, 6][tier]])
  if (hasLevel(character, 'Daredevil', 10)) rows.push(['Daredevil', 3])
  const threshold = effectiveScore == null ? null : rows.reduce((sum, [, value]) => sum + value, 0)
  return { immune, rows, threshold }
}

// Campaign ruling follows the inclusive Daredevil example on p. 174.
function meetsThreshold(character, damageAfterReduction) {
  const { immune, threshold } = massiveDamageThreshold(character)
  return !immune && threshold != null && damageAfterReduction > 0 && damageAfterReduction >= threshold
}

export function massiveDamageSave(character, damageAfterReduction, hpAfterHit) {
  return hpAfterHit > 0 && meetsThreshold(character, damageAfterReduction)
}

// Core PDF p. 174. Keep one clock and one daily use on the sheet. The
// incoming amount has already been adjusted for any qualifying save.
const delayKey = 'day:core.delay-damage'
export function delayRounds(character) {
  const level = character.classes?.find(c => c.name === 'Daredevil')?.levels
  if (!(level >= 7) || character.abilityUses?.[delayKey] || character.conditions?.some(c => c.delayedHit)) return 0
  return level
}

export function delayDamage(character, amount, physical, activeArmor) {
  const rounds = delayRounds(character)
  if (!rounds) return { error: 'Delay Damage is unavailable.' }
  const prevented = Math.min(amount, damageReduction(character, activeArmor, physical))
  const damage = amount - prevented
  if (!Number.isSafeInteger(damage) || damage <= 0) return { error: 'No damage remains to delay.' }
  // Campaign ruling. Spend all protection now and defer only actual HP loss.
  const { hp, conditions } = applyNetDamage(character, damage)
  const loss = character.hp - hp
  if (!Number.isSafeInteger(loss) || loss <= 0) return { error: 'No HP loss to delay. Use Take damage to apply protection.' }
  const row = {
    id: 'core.delay-damage', kind: 'ability', name: 'Delay Damage', group: 'core.delay-damage',
    duration: 'round', rounds, effects: [], delayedHit: { loss, damage, massive: physical && meetsThreshold(character, damage),
      ...(physical === 'electrical' && { electrical: true }) },
    description: loss + ' HP loss pending. DR and temporary HP already applied.',
  }
  return {
    updated: { ...character, abilityUses: { ...character.abilityUses, [delayKey]: 1 },
      conditions: [...conditions, row] },
    message: `${prevented} prevented · ${damage - loss} temporary HP used · ${loss} HP loss delayed for ${rounds} rounds.`,
  }
}

// Drugs in the Wasteland, PDF pp. 1–2 (DRUGS-04) and approved Med-X.
// Select a single reduction per hit. Internal HP damage bypasses armor.
export function damageReduction(character, activeArmor, physical) {
  const weapon = physical === true
  const energy = physical === 'energy' || physical === 'electrical'
  // Fallout PDF pp. 30–31. Glowing One 8 grants DR 4.
  let reduction = character.classes?.some(c => c.name === 'Glowing One' && c.levels >= 8) ? 4 : 0
  // Fallout PDF p. 20, Core PDF p. 25. Use the highest applicable flat
  // source under the campaign's Damage and mitigation stacking rule.
  const hide = featCount(character, 'Tough Hide')
  const tough = toughReduction(character)
  if (hide) reduction = Math.max(reduction, 3)
  if (weapon) reduction = Math.max(reduction, tough)
  if (weapon || energy || physical === 'armor' || physical === 'fire') {
    // Fallout d20 Rules, PDF pp. 74–75, Tables 5-17 through 5-19.
    if (Number.isSafeInteger(activeArmor?.dr)) reduction = Math.max(reduction, activeArmor.dr)
    if (energy && activeArmor?.name === 'Tesla Armor') reduction = Math.max(reduction, 10)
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
  // Fallout p. 18. This perk is always on. Older saves can also have
  // the former single-use activation prepared for the next hit.
  let scars = featCount(character, 'Hide of Scars') > 0
  for (const [source, amount] of conditionRows(character, ['stat.damage-reduction'])) {
    const name = source?.trim().toLowerCase()
    // FALLOUT-55. Smart Survival and Hide of Scars are additional benefits.
    if (name === 'hide of scars' && amount === 5) {
      scars = true
      continue
    }
    if (hide && name === 'tough hide' && amount === 3) continue
    if (tough && name === 'damage reduction ' + tough + '/—' && amount === tough) continue
    reduction += amount
  }
  if (scars && physical !== 'fire') reduction += 5
  return Math.max(0, reduction)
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

export function applyDamage(character, activeArmor, amount, physical, { combat = false } = {}) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return { hp: character.hp, conditions: character.conditions ?? [] }
  const damage = Math.max(0, amount - damageReduction(character, activeArmor, physical))
  return applyNetDamage(character, damage, combat && physical)
}

// Core pp. 24, 142, 174. Compare damage after DR and Defensive Roll,
// before temporary HP. Delayed hits check remaining HP when settled.
export function applyNetDamage(character, damage, combatHit = false) {
  let remaining = damage
  let { hp, conditions = [] } = character
  for (const pool of activeTemporaryPools(character)) {
    if (!remaining) break
    const spent = Math.min(remaining, pool.temporaryHp)
    conditions = spendTemporaryHp(conditions, pool.id, spent)
    remaining -= spent
  }
  conditions = conditions.filter(row => row.kind !== 'ability' || row.duration !== 'damage')
  hp -= remaining
  if (combatHit && massiveDamageSave(character, damage, hp)) conditions.push(massiveCheck(damage, combatHit === 'electrical'))
  return { hp, conditions }
}

// Preserve a pending massive damage check across navigation and reload.
function massiveCheck(damage, electrical) {
  return { kind: 'massive-damage', id: crypto.randomUUID(), name: 'Massive damage',
    ...(electrical && { against: 'electrical' }),
    description: 'Resolve a DC 15 Fortitude save in Combat for a hit dealing ' + damage + ' damage.', effects: [] }
}

export function settleDelayedHit(character, { loss, damage, massive, electrical }) {
  const hp = character.hp - loss
  if (!Number.isSafeInteger(loss) || loss <= 0 || !Number.isSafeInteger(hp)) {
    return { error: 'Check current HP before resolving delayed damage.' }
  }
  const check = massive && hp > 0
  const conditions = check ? [...character.conditions, massiveCheck(damage, electrical)] : character.conditions
  return { updated: { ...character, hp, conditions },
    message: 'Delay Damage ended · ' + loss + ' HP lost.' + (check ? ' Resolve massive damage in Combat.' : '') }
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
