import { featCount } from './passives.js'
import { signedModifier } from './skill-check.js'
import { combatActionBlock } from './total-defense.js'
import { wealthBonus } from './workshop.js'
import { wreckKey } from './salvage-identity.js'

// Future PDF p. 14, Table 1–1. Mecha and starships are reference only in 2277.
export const salvageTargets = [
  ['Vehicle · Huge or smaller', 30, 15, 1],
  ['Vehicle · Gargantuan', 60, 20, 2],
  ['Vehicle · Colossal', 180, 25, 3],
  ['Robot · Tiny or smaller', 10, 20, 1],
  ['Robot · Small to Large', 30, 25, 2],
  ['Robot · Huge or bigger', 60, 30, 3],
  ['Cybernetic attachment · Replacement', 10, 15, 1],
  ['Cybernetic attachment · Enhancement', 30, 20, 2],
].map(([type, minutes, dc, gain]) => ({ type, minutes, dc, gain }))

export function alreadySalvaged(character, roster, name) {
  return [character, ...roster].some(actor =>
    actor.salvaged?.some(entry => wreckKey(entry.name) === wreckKey(name)))
}

export function salvagePlan(character, type, take) {
  const target = salvageTargets.find(row => row.type === type)
  if (!target || ![0, 10, 20].includes(take)) return
  // Future p. 33. Skilled Salvager competes with other competence bonuses.
  const level = character.classes?.find(c => c.id ? c.id === 'future.class.technosavant' : c.name === 'Technosavant')?.levels ?? 0
  const minutes = target.minutes * (take === 20 ? 20 : 1) / (level >= 8 ? 2 : 1)
  const bonuses = level < 4 ? [] : [{ source: 'Skilled Salvager', type: 'competence', amount: Math.floor(level / 2) }]
  return { ...target, minutes, bonuses }
}

export function salvageBlock(character, roster, name) {
  if (!featCount(character, 'Salvage')) return 'Requires the Salvage feat.'
  if (alreadySalvaged(character, roster, name)) return 'This target has already been salvaged.'
  const wealth = wealthBonus(character)
  if (wealth == null || wealth < 0) return 'Record a Wealth bonus first.'
  return combatActionBlock(character)
}

// Resolve after any action point adjustment. Never credit the same wreck twice.
export function finishSalvage(character, roster) {
  const pending = character.salvageCheck
  if (!pending || !Number.isSafeInteger(pending.total) || !pending.name?.trim()) return
  const target = salvageTargets.find(row => row.type === pending.type)
  if (!target) return
  const { name, total, failed, minutes } = pending
  const actor = { ...character, salvageCheck: undefined }
  const result = name + ' · ' + minutes + ' min · Search ' + total + ' vs DC ' + target.dc + '. '
  if (failed || total < target.dc) {
    return { ...actor, salvageMessage: result + (failed ? 'Jinx failure. ' : '') + 'No gain. Spend the time again to retry.' }
  }
  if (alreadySalvaged(character, roster, name)) return { ...actor, salvageMessage: result + 'Already salvaged. No gain.' }
  const wealth = wealthBonus(character)
  const next = wealth + target.gain
  if (wealth == null || wealth < 0 || !Number.isSafeInteger(next)) return
  const saves = character.saves.map(row => row[0] !== 'Wealth' ? row :
    ['Wealth', signedModifier(next), [...(row[2] ?? [['Previous Wealth', row[1]]]), ['Salvage · ' + name, signedModifier(target.gain)]]])
  return { ...actor, saves, salvaged: [...(actor.salvaged ?? []), pending],
    salvageMessage: result + 'Wealth ' + signedModifier(wealth) + ' → ' + signedModifier(next) + '.' }
}
