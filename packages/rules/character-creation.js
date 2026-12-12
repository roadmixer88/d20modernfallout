export const ABILITY_KEYS = Object.freeze(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'])

// Core Rulebook PDF p. 16, with the Fallout campaign budget from FALLOUT-10.
export const POINT_BUY_BUDGET = 30
export const POINT_BUY_COSTS = Object.freeze({
  8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 6, 15: 8, 16: 10, 17: 13, 18: 16,
})

export function pointBuyTotal(scores) {
  let total = 0
  for (const ability of ABILITY_KEYS) {
    const score = scores[ability]
    if (!Number.isInteger(score) || !Object.hasOwn(POINT_BUY_COSTS, score)) return null
    total += POINT_BUY_COSTS[score]
  }
  return total
}

export function abilityModifier(score) {
  return Math.floor((score - 10) / 2)
}

export function deriveLevelOne({
  scores, heroClass, species = {}, extraHitPoints = 0, extraInitiative = 0,
  extraFortitude = 0, extraReflex = 0, extraWill = 0, extraReputation = 0,
  extraWealth = 0, occupationReputation = 0, occupationWealth = 0, wealthRoll = null,
}) {
  const {
    abilityAdjustments = {}, intelligenceOverride, levelAdjustment = 0,
    hitDie = heroClass.hitDie, naturalDefense = 0, sizeModifier = 0,
    grappleModifier = 0, speed = 30,
  } = species
  const adjustedScores = Object.fromEntries(ABILITY_KEYS.map((ability) => [
    ability, Math.max(1, scores[ability] + (abilityAdjustments[ability] ?? 0)),
  ]))
  if (intelligenceOverride !== undefined) adjustedScores.INT = intelligenceOverride
  const modifiers = Object.fromEntries(ABILITY_KEYS.map((ability) => [
    ability, abilityModifier(adjustedScores[ability]),
  ]))

  // Core starting HP (PDF p. 13) and the class skill minimum (PDF p. 21).
  const maxHP = Math.max(1, hitDie + modifiers.CON) + extraHitPoints
  const skillPoints = 4 * Math.max(1, heroClass.skillPoints + modifiers.INT)
  const { bab } = heroClass

  return {
    scores: adjustedScores,
    modifiers,
    level: 1,
    effectiveLevel: 1 + levelAdjustment,
    hitDie,
    maxHP,
    hp: maxHP,
    defense: 10 + heroClass.defense + modifiers.DEX + naturalDefense + sizeModifier,
    initiative: modifiers.DEX + extraInitiative,
    speed,
    fortitude: heroClass.fortitude + modifiers.CON + extraFortitude,
    reflex: heroClass.reflex + modifiers.DEX + extraReflex,
    will: heroClass.will + modifiers.WIS + extraWill,
    bab,
    melee: bab + modifiers.STR + sizeModifier,
    ranged: bab + modifiers.DEX + sizeModifier,
    grapple: bab + modifiers.STR + grappleModifier,
    reputation: heroClass.reputation + occupationReputation + extraReputation,
    wealth: wealthRoll === null ? null : Math.max(0, wealthRoll + occupationWealth + extraWealth),
    actionPoints: 5,
    skillPoints,
    rankCaps: { class: 4, crossClass: 2 },
  }
}
