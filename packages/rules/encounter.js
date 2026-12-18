import { experienceAwards } from '../compendium/experience-awards.js'

// Core PDF pp. 206–208. Only independent obstacles faced together count.
export function rating(kind, value, noSave = false, magical = false) {
  if (!Number.isSafeInteger(value) || value < 0) return
  if (kind === 'skill') return Math.min(6, Math.max(0, Math.floor(value / 5) - 2))
  if (kind === 'creature') return value
  if (value < 1) return
  const base = kind === 'ongoing' ? value + 3 : value
  const result = base + Number(noSave) + Number(magical)
  if (Number.isSafeInteger(result)) return result
}

export function encounterLevel(ratings, divisor = 1, advantage = 0) {
  if (!ratings.length || !ratings.every(n => Number.isSafeInteger(n) && n >= 0)) return
  const sum = ratings.reduce((a, b) => a + b, 0)
  const mean = Math.floor(sum / ratings.length)
  const adjustment = ratings.length === 1 ? 0 : Math.min(6, ratings.length)
  const numerator = (mean + adjustment) * (3 + advantage)
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(sum)) return
  return { mean, adjustment, level: Math.floor(numerator / (3 * divisor)) }
}

// CORE-30. Round the average once. Keep a fractional EL 0 total through division.
export function partyAward(level, participants) {
  if (!Number.isSafeInteger(level) || level < 0 || level > 20 || !participants.length ||
    !participants.every(n => Number.isSafeInteger(n) && n >= 1)) return
  const average = Math.round(participants.reduce((a, b) => a + b, 0) / participants.length)
  if (average > 20) return
  const listed = experienceAwards[Math.max(0, average - 3)][Math.max(1, level) - 1]
  if (listed === null) return { average, total: null }
  const total = level ? listed : listed / 2
  return { average, total, share: Math.floor(total / participants.length) }
}
