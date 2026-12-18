export const ABILITY_KEYS = Object.freeze(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'])
export const abilityNames = Object.freeze(['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'])

// Core PDF pp. 43–45 and Fallout PDF pp. 11–13. A background can grant
// more ranks than the normal cap. Preserve the grant and limit only purchases.
export function skillPurchaseLimit(skill) {
  return Math.max(0, skill.cap - skill.grantedRanks)
}

export function invalidSkillPurchase(skill) {
  return !Number.isInteger(skill.ranks * skill.cost) || skill.ranks < 0 || skill.ranks > skillPurchaseLimit(skill)
}

// Core PDF pp. 33–35, 43–45. Occupation overlap changes competence, not ranks.
export function startingSkillTerms(skill, smartySkill, permanent) {
  const smarty = !skill.alwaysCrossClass && skill.name === smartySkill
  const classSkill = smarty || skill.classContext !== 'Cross-class'
  return {
    permanent, cost: 1, // Campaign rule for both class and cross-class ranks.
    cap: classSkill || permanent ? 4 : 2,
    classContext: smarty ? 'Class skill (Smarty Pants)' : permanent ? 'Class skill (occupation)' : skill.classContext,
    occupationBonus: permanent && classSkill ? 1 : 0,
  }
}

// Fallout PDF pp. 8–9, 13–16. Scoped bonuses (e.g. Bruiser) belong to the
// specific check, not to the permanent score or the character's base Defense.
function adjustment(record, target) {
  return (record?.effects ?? []).reduce((sum, effect) =>
    effect.op === 'add' && effect.target === target && !effect.scope ? sum + effect.value : sum, 0)
}

// Fallout d20 Rules PDF p. 14. A single roll can replace INT with 1d6,
// subtract 1d4 or 2, or add 1d4. The fixed −2 is already in the d4 range.
export function mutantIntelligenceResults(base) {
  if (!Number.isInteger(base) || base < 3 || base > 18) return []
  const results = new Set([1, 2, 3, 4, 5, 6])
  for (let roll = 1; roll <= 4; roll++) {
    if (base > roll) results.add(base - roll)
    results.add(base + roll)
  }
  return [...results].sort((a, b) => a - b)
}

export function originModifiers(species, traits = [], mutantIntelligence = '') {
  const abilityChanges = records => Object.fromEntries(ABILITY_KEYS.map((key, index) => {
    const target = 'ability.' + abilityNames[index].toLowerCase() + '.score'
    return [key, records.reduce((sum, record) => sum + adjustment(record, target), 0)]
  }))
  return {
    abilityAdjustments: abilityChanges([species]),
    intelligenceOverride: species?.name === 'Super Mutant' && mutantIntelligence !== ''
      ? Number(mutantIntelligence) : undefined,
    traitAdjustments: abilityChanges(traits),
    combatStrengthBonus: traits.some(trait => trait.name === 'Bruiser') ? 1 : 0,
    initiative: traits.reduce((sum, trait) => sum + adjustment(trait, 'initiative'), 0),
    levelAdjustment: species?.effectiveCharacterLevelAdjustment,
    hitDie: species?.hitDieOverride && Number(species.hitDieOverride.split('d')[1]),
    speed: species?.speedFeet,
    sizeModifier: species?.sizeConsequences?.attack,
    grappleModifier: species?.sizeConsequences?.grapple,
    naturalDefense: adjustment(species, 'defense.natural-armor'),
    defenseSize: species?.sizeConsequences?.defense ?? 0,
    size: species?.size,
    speciesName: species?.name,
    defenseTraits: traits.map(trait => [trait.name, adjustment(trait, 'defense.total')]).filter(([, value]) => value),
  }
}

// Leave below-minimum results intact for draft validation.
export function creationScores(scores, origin = {}) {
  return Object.fromEntries(ABILITY_KEYS.map(key => {
    const adjusted = key === 'INT' && origin.intelligenceOverride !== undefined
      ? origin.intelligenceOverride : scores[key] + (origin.abilityAdjustments?.[key] ?? 0)
    return [key, adjusted + (origin.traitAdjustments?.[key] ?? 0)]
  }))
}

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

// Core PDF pp. 131–134 and CORE-01. The legacy numeric input used a single size modifier.
export function baseDefenseRows(dexterity, classes, origin = {}) {
  const rows = [['Base', 10], ['Dexterity', dexterity], ...classes]
  if (origin.naturalDefense) rows.push([origin.speciesName ? 'Natural armor (' + origin.speciesName + ')' : 'Natural armor', origin.naturalDefense])
  const size = origin.defenseSize ?? origin.sizeModifier
  if (size) rows.push([origin.size ? 'Size (' + origin.size + ')' : 'Size', size])
  return [...rows, ...(origin.defenseTraits ?? [])]
}

export function deriveLevelOne({
  scores, heroClass, species = {}, extraHitPoints = 0, extraInitiative = 0, bigBully = false,
  extraFortitude = 0, extraReflex = 0, extraWill = 0, extraReputation = 0,
  extraWealth = 0, occupationReputation = 0, occupationWealth = 0, wealthRoll = null,
}) {
  const {
    levelAdjustment = 0,
    hitDie = heroClass.hitDie, sizeModifier = 0,
    grappleModifier = 0, speed = 30,
  } = species
  const adjustedScores = creationScores(scores, species)
  for (const key of ABILITY_KEYS) adjustedScores[key] = Math.max(1, adjustedScores[key])
  const modifiers = Object.fromEntries(ABILITY_KEYS.map((ability) => [
    ability, abilityModifier(adjustedScores[ability]),
  ]))

  // Fallout PDF pp. 15, 21. Apply combat-only bonuses before computing the modifier.
  const combatStrength = abilityModifier(adjustedScores.STR + (species.combatStrengthBonus ?? 0)
    + (bigBully ? Math.max(1, -modifiers.INT) : 0))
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
    defense: baseDefenseRows(modifiers.DEX, [['Class bonus', heroClass.defense]], species)
      .reduce((sum, [, value]) => sum + value, 0),
    initiative: modifiers.DEX + (species.initiative ?? 0) + extraInitiative,
    speed,
    fortitude: heroClass.fortitude + modifiers.CON + extraFortitude,
    reflex: heroClass.reflex + modifiers.DEX + extraReflex,
    will: heroClass.will + modifiers.WIS + extraWill,
    bab,
    melee: bab + combatStrength + sizeModifier,
    ranged: bab + modifiers.DEX + sizeModifier,
    grapple: bab + combatStrength + grappleModifier,
    reputation: heroClass.reputation + occupationReputation + extraReputation,
    wealth: wealthRoll === null ? null : Math.max(0, wealthRoll + occupationWealth + extraWealth),
    actionPoints: 5,
    skillPoints,
    rankCaps: { class: 4, crossClass: 2 },
  }
}

// Fallout PDF p. 16. These affect checks, never ranks, costs or prerequisites.
export function startingTraitSkillModifiers(activeTraits, skill) {
  const modifiers = []
  for (const { name, option } of activeTraits) {
    if (name === 'Tech Wizard' && option === skill.name) modifiers.push({ source: name, amount: 2 })
    if (name === 'Ham Fisted' && /^(Computer Use|Disable Device|Craft \(.+\))$/.test(skill.name)) {
      modifiers.push({ source: name, amount: -4 })
    }
  }
  return modifiers
}
