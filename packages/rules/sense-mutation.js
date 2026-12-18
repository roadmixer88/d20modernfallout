import { actsAsDisabled, pendingAttack } from './injury-recovery.js'
import { featCount } from './passives.js'
import { combatActionBlock } from './total-defense.js'

const retryKey = subject => 'day:sense-mutation:' + subject.trim().toLowerCase().replace(/\s+/g, ' ')

export function senseBlock(character, subject) {
  if (!featCount(character, 'Sense Mutation')) return 'Requires Sense Mutation.'
  return combatActionBlock(character) ||
    (pendingAttack(character) && 'Finish the pending attack first.') ||
    (actsAsDisabled(character) && 'No full-round actions while disabled.') ||
    (character.abilityUses?.[retryKey(subject)] && 'Wait 24 hours before observing this creature again.')
}

// Core p. 74. Each full 10 feet imposes a penalty, even within the feat's range.
export function spotCircumstances(distance, distracted) {
  if (!Number.isFinite(distance) || distance < 0 || distance > 30) return
  const rows = []
  if (distance >= 10) rows.push(['Spot distance', -Math.floor(distance / 10)])
  if (distracted) rows.push(['In the midst of activity', -5])
  return rows
}

// Apocalypse pp. 59–60. The observer learns only what the GM discloses.
export function senseOutcome({ total, failed, wisdom }, disguise, different, charisma) {
  if (!Number.isSafeInteger(disguise)) return
  const opposition = disguise + (different ? 5 : 0)
  const margin = total - opposition
  if (margin <= -5) return { opposition, blocked: true, text: 'No information. Wait 24 hours before trying again.' }
  if (failed || margin < 0) return { opposition, text: 'No information.' }
  if (margin === 0) {
    if (wisdom == null || !Number.isSafeInteger(charisma) || charisma < 0) {
      return { opposition, text: 'Tie. Compare Spot Wisdom and Disguise Charisma with the GM. Higher wins. Reroll if equal.' }
    }
    if (wisdom === charisma) return { opposition, text: 'Equal key abilities. Reroll both checks.' }
    if (wisdom < charisma) return { opposition, text: 'No information.' }
  }
  return { opposition, text: margin >= 10 ? 'Ask about cosmetic, minor and major mutations and drawbacks.'
    : margin >= 5 ? 'Ask about cosmetic mutations and drawbacks.' : 'Ask whether the creature is mutated.' }
}

export function finishSense(character, blocked) {
  const { senseMutation, ...rest } = character
  return blocked ? { ...rest, abilityUses: { ...rest.abilityUses, [retryKey(senseMutation.subject)]: 1 } } : rest
}
