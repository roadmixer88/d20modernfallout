import { getAbilityCheck } from './ability-check.js'
import { featCount } from './passives.js'

// Core Table 4-11 (PDF p. 122). Use the printed limits, including their rounding.
const limits = [
  [0,0,0], [3,6,10], [6,13,20], [10,20,30], [13,26,40], [16,33,50],
  [20,40,60], [23,46,70], [26,53,80], [30,60,90], [33,66,100],
  [38,76,115], [43,86,130], [50,100,150], [58,116,175], [66,133,200],
  [76,153,230], [86,173,260], [100,200,300], [116,233,350], [133,266,400],
  [153,306,460], [173,346,520], [200,400,600], [233,466,700], [266,533,800],
  [306,613,920], [346,693,1040], [400,800,1200], [466,933,1400],
]
const sizes = ['fine','diminutive','tiny','small','medium','large','huge','gargantuan','colossal']
const multipliers = [0.125,0.25,0.5,0.75,1,2,4,8,16]
const penalties = new Set(['Balance','Climb','Escape Artist','Hide','Jump','Move Silently','Tumble'])

export function unitWeight(weight) {
  const match = /^(\d+(?:\.\d*)?|\.\d+)\s*(?:lbs?\.?)?$/i.exec(String(weight ?? '').trim())
  return match && Number.isFinite(Number(match[1])) ? Number(match[1]) : null
}

export function itemWeight(item) {
  const base = unitWeight(item.weight)
  if (item.futureLoad) return (base ?? 0) + item.loaded * (item.futureLoad.weight ?? 0)
  if (!item.apocalypse || base === null) return base
  return base + (item.apocalypse.cartridgeWeight ?? 0) + (item.apocalypse.payloadWeight ?? 0)
}

export function incompleteLoad(item) {
  if (item.pl7Weapon && item.loaded > 0) return true
  if (item.futureLoad) return item.futureLoad.weight == null || unitWeight(item.weight) == null
  return item.apocalypse && (item.apocalypse.partialWeight || item.apocalypse.cartridgeWeight == null || item.apocalypse.payloadWeight == null)
}

export function carriedItems(inventory = []) {
  return inventory.filter(item => item.quantity !== 0 && !['stored', 'worn'].includes(item.carryStatus))
}

export function loadThresholds(strength, size = 'medium', smallFrame = false) {
  const steps = Math.max(0, Math.floor(strength / 10) - 2)
  const index = sizes.indexOf(size)
  const factor = 4 ** steps * (multipliers[index] ?? 1)
  return limits[Math.max(0, strength - steps * 10)].map(n => n * factor * (smallFrame ? 8 : 10) / 10)
}

export function carrying(character, armor) {
  const items = carriedItems(character.inventory)
  let weight = 0, unknown = 0, equipment = 0
  for (const item of items) {
    const lb = itemWeight(item)
    if (lb === null || incompleteLoad(item)) unknown++
    if (lb !== null) weight += lb * (item.quantity ?? 1)
    // Core pp. 116–118. Equipment bonuses do not stack.
    if (item.carryStatus === 'in-use') {
      if (/^backpack$/i.test(item.name)) equipment = Math.max(equipment, 1)
      if (/^mesh vest$/i.test(item.name)) equipment = 2
    }
  }
  const score = getAbilityCheck(character, 'STR', armor).effectiveScore
  if (!Number.isSafeInteger(score)) return { weight, unknown, penalty: 0 }
  const helix = character.classes?.find(c => c.name === 'Helix Warrior')?.levels ?? 0
  const strength = score + equipment + Math.min(3, featCount(character, 'Strong Back')) + (helix ? 4 : 0)
  const size = character.size ?? (['Super Mutant','Deathclaw'].includes(character.species) ? 'large' : 'medium')
  const index = sizes.indexOf(size.toLowerCase())
  const effectiveSize = sizes[Math.min(8, (index < 0 ? 4 : index) + Number(helix >= 4))]
  const small = character.specialAbilities?.some(t => (t.name ?? t) === 'Small Frame')
  const thresholds = loadThresholds(strength, effectiveSize, small)
  const level = thresholds.filter(n => weight - n > Number.EPSILON * Math.max(1,weight) * 8).length
  return { weight, unknown, strength, thresholds, level, label: ['Light','Medium','Heavy','Overloaded'][level],
    penalty: [0,-3,-6,-6][level], dexCap: [null,3,1,0][level], overloaded: level === 3 }
}

// Core PDF p. 75 counts worn gear for Swim even when it is exempt from load.
export function swimLoad(character) {
  let weight = 0, unknown = 0
  for (const item of character.inventory ?? []) {
    if (item.carryStatus === 'stored' || item.quantity === 0) continue
    const lb = itemWeight(item)
    if (lb == null || incompleteLoad(item)) unknown++
    if (lb != null) weight += lb * (item.quantity ?? 1)
  }
  return { weight, unknown, penalty: -Math.floor((weight + weight * Number.EPSILON * 8) / 5) }
}

export function loadSkillPenalty(character, skill, armor) {
  if (skill.name === 'Swim') {
    const { penalty, unknown } = swimLoad(character)
    return penalty ? [[unknown ? 'Swim gear (known weight only)' : 'Swim gear', penalty]] : []
  }
  if (!penalties.has(skill.name)) return []
  const { penalty } = carrying(character, armor)
  return penalty ? [['Encumbrance', penalty]] : []
}

// FALLOUT-56. Apply to unarmored movement first and keep the slower limit.
export function loadSpeed(speed, level) {
  if (!level) return speed
  if (level === 3) return Math.min(speed, 5)
  if (level === 2) return Math.floor(speed / 10) * 5
  return ({20:15,30:20,40:30,50:40,60:50})[speed] ?? Math.floor(speed * 2 / 15) * 5
}
