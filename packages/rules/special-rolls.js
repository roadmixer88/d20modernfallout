import { getAbilityCheck } from './ability-check.js'
import { rollDice } from './dice.js'
import { combatActionBlock } from './total-defense.js'
import { hasMutation } from './passives.js'

const roundKey = 'round:action-point'
const fateKey = 'day:future.swindler.cheat-fate'
const trustKey = 'round:future.field-officer.action-trust'
const levels = (hero, name) => hero.classes?.find(row => row.name === name)?.levels ?? 0
const has = (records, name) => records?.some(row => (row.name ?? row) === name)
const uses = (hero, key) => hero.abilityUses?.[key] ?? 0
const increment = (hero, key) => ({ ...hero, abilityUses: { ...hero.abilityUses, [key]: uses(hero, key) + 1 } })

// The Daredevil feature (Core PDF p. 174) changes the spending limit.
// The identically named Future feat (PDF p. 12) changes the die size.
export function actionPointLimit(character) {
  return levels(character, 'Daredevil') >= 4 ? 2 : 1
}

function spendBlock(character) {
  if (!(character.actionPoints > 0)) return 'No action points left.'
  if (uses(character, roundKey) >= actionPointLimit(character)) return 'Action point limit reached this round.'
}

function spend(character) {
  return { ...increment(character, roundKey), actionPoints: character.actionPoints - 1 }
}

// d20 Future PDF p. 27. Transferring points is a free action, separate from
// spending the officer's own action point to help an ally.
export function trustRecipients(character, roster) {
  return roster.filter(row => row.id !== character.id && levels(row, 'Field Officer') >= 10)
}

export function transferPoints(character, roster, recipientId, amount) {
  const error = combatActionBlock(character)
  if (error) return { error }
  const officer = trustRecipients(character, roster).find(row => row.id === recipientId)
  if (!officer) return { error: 'Choose a consenting level 10 Field Officer.' }
  if (!Number.isSafeInteger(amount) || !(amount > 0 && amount <= character.actionPoints) ||
      !Number.isSafeInteger(officer.actionPoints + amount)) return { error: 'Choose a whole number of available action points.' }
  return {
    updated: { ...character, actionPoints: character.actionPoints - amount },
    others: [{ ...officer, actionPoints: officer.actionPoints + amount }],
    message: 'Transferred ' + amount + ' AP to ' + officer.name + '.',
  }
}

// Apocalypse PDF p. 43. Keep the actual die in the main result and the
// discarded one in the breakdown, without adding it to the modifier.
export function rollWithTraits(character, { dice, modifier, targets = [], rows = [], critical, multiplier, copies = 1 }, random = Math.random) {
  const roll = rollDice(dice, modifier, random)
  // FALLOUT-04, PDF p. 15. Keep bonus dice outside the critical dice pool.
  if (roll && critical && has(character.specialAbilities, 'Finesse')) {
    const pool = [...roll.dice, ...rollDice(dice, 0, random).dice].sort((a, b) => a - b)
    roll.dice = pool.slice(0, roll.count)
    roll.total = roll.dice.reduce((sum, n) => sum + n, roll.adjustment + roll.bonus)
    rows = [...rows, ['Finesse · discarded', pool.slice(roll.count).join(' + '), { discarded: true }]]
  }
  if (roll && multiplier === 1.5) {
    const extras = rows.reduce((sum, row) => sum + (row[2]?.extraDice ? row[1] : 0), 0)
    const half = Math.floor((roll.total - extras) / (2 * copies))
    rows = [...rows, ['Increased Damage', half, { scaled: true }]]
    roll.total += half
  }
  if (roll?.count !== 1 || roll.sides !== 20 || !targets.includes('save.will') ||
      !has(character.mutations, 'Dual Brains')) return { roll, rows }
  const other = rollDice(dice, modifier, random)
  const [kept, discarded] = roll.total >= other.total ? [roll, other] : [other, roll]
  return { roll: kept, rows: [...rows, ['Dual Brains · discarded d20', String(discarded.dice[0]), { discarded: true }]] }
}

function boostRules(character, entry) {
  const noSweat = levels(character, 'Negotiator') >= 5
  const count = (character.level >= 15 ? 3 : character.level >= 8 ? 2 : 1) + Number(noSweat)
  const sides = has(character.feats, 'Action Boost') ? 8 : 6
  const faith = !entry.targets.includes('level.check') && has(character.talents, 'Faith')
  const wisdom = faith ? getAbilityCheck(character, 'WIS').modifier : undefined
  const source = ['Core PDF p. 37', noSweat && 'No Sweat p. 188', faith && 'Faith p. 30',
    actionPointLimit(character) > 1 && 'Daredevil p. 174', sides === 8 && 'Future PDF p. 12'].filter(Boolean).join(' · ')
  return { dice: count + 'd' + sides, wisdom, source }
}

// Only rolls offered by the caller as current and still unresolved can be
// modified. Automatic checks and settled results omit targets or set resolved.
export function specialRollOptions(character, roster, entry) {
  if (!entry?.roll || entry.resolved || !entry.targets?.length) return []
  const { roll, targets } = entry
  const options = []
  if (roll.count === 1 && roll.sides === 20 && !entry.take &&
      targets.some(target => ['save.all', 'skill.check', 'ability.check', 'attack.roll', 'level.check', 'initiative.check'].includes(target))) {
    const { dice, wisdom, source } = boostRules(character, entry)
    options.push({
      id: 'action-point', name: 'Spend 1 AP',
      description: 'Roll ' + dice + ' and keep the highest die' +
        (wisdom != null ? ', then add Faith (WIS ' + (wisdom >= 0 ? '+' : '') + wisdom + ')' : '') + ' before the outcome is known.',
      source, disabled: spendBlock(character) || (wisdom === null ? 'Record Wisdom for Faith.' : undefined),
    })
    const officers = trustRecipients(character, roster)
    officers.forEach((officer, index) => {
      const duplicate = officers.some(other => other !== officer && other.name === officer.name)
      options.push({
        id: 'trust:' + officer.id, name: 'Action Trust · ' + officer.name + (duplicate ? ' #' + (index + 1) : ''),
        description: 'With sight and hearing, spend 1 of this officer’s AP to add both dice of 2d6.',
        source: 'D20 Future PDF p. 27',
        disabled: combatActionBlock(officer) || (entry.assistedBy?.includes(officer.id) && 'This officer already assisted this roll.') ||
          spendBlock(officer) || (uses(officer, trustKey) ? 'This officer already used Action Trust this round.' : undefined),
      })
    })
  }
  if (levels(character, 'Swindler') >= 1) options.push({
    id: 'cheat-fate', name: 'Cheat Fate', source: 'D20 Future PDF p. 31',
    description: 'Reroll before the outcome is known. Keep the new result even if lower.',
    disabled: uses(character, fateKey) ? 'Already used today.' : undefined,
  })
  if ((has(character.feats, 'Blind-Fight') || hasMutation(character, 'Hypersensitivity')) && targets.includes('roll.custom') &&
      roll.count === 1 && roll.sides === 100 && !entry.blindFight) options.push({
    id: 'blind-fight', name: 'Blind-Fight', source: 'Core PDF p. 81',
    description: 'Only for a failed melee concealment miss chance. Reroll once.',
  })
  return options
}

function reroll(character, entry, random) {
  const { count, sides, adjustment, bonus } = entry.roll
  const dice = count + 'd' + sides + (adjustment < 0 ? adjustment : '+' + adjustment)
  const rows = entry.rows.filter(row => !row[2]?.discarded && !row[2]?.scaled)
  const result = rollWithTraits(character, { ...entry, dice, modifier: bonus, rows }, random)
  result.rows = result.rows.map(row => {
    const extra = row[2]
    if (!extra?.extraDice) return row
    const diceRoll = rollDice(extra.extraDice, 0, random)
    const delta = diceRoll.total - row[1]
    result.roll.bonus += delta
    result.roll.total += delta
    return [extra.name + ' (' + extra.extraDice + ' · ' + diceRoll.dice.join(' + ') + ')', diceRoll.total, extra]
  })
  return result
}

export function applySpecialRoll(character, roster, entry, id, random = Math.random) {
  const option = specialRollOptions(character, roster, entry).find(row => row.id === id)
  if (!option || option.disabled) return { error: option?.disabled ?? 'This roll option is unavailable.' }
  let updated = { ...character }
  const others = []
  let roll = { ...entry.roll }
  let rows = [...(entry.rows ?? [])]
  if (!rows.length && roll.bonus) rows.push(['Modifier', roll.bonus])
  if (id === 'cheat-fate' || id === 'blind-fight') {
    const next = reroll(character, { ...entry, rows }, random)
    roll = next.roll
    rows = [...next.rows, [option.name + ' · previous result', String(entry.result)]]
    if (id === 'cheat-fate') updated = increment(character, fateKey)
  } else {
    const trust = id.startsWith('trust:')
    const { dice, wisdom } = trust ? { dice: '2d6' } : boostRules(character, entry)
    const pool = rollDice(dice, 0, random)
    const amount = trust ? pool.total : Math.max(...pool.dice)
    rows.push([option.name + ' (' + dice + ' · ' + pool.dice.join(', ') + ')', amount])
    if (wisdom != null) rows.push(['Faith (WIS)', wisdom])
    roll.total += amount + (wisdom ?? 0)
    roll.bonus += amount + (wisdom ?? 0)
    if (trust) {
      const officer = trustRecipients(character, roster).find(hero => id === 'trust:' + hero.id)
      others.push(increment(spend(officer), trustKey))
      entry = { ...entry, assistedBy: [...(entry.assistedBy ?? []), officer.id] }
    } else updated = spend(character)
  }
  const result = entry.minimum == null ? roll.total : Math.max(entry.minimum, roll.total)
  return {
    updated, others, entry: { ...entry, roll, rows, result, ...(id === 'blind-fight' && { blindFight: true }) },
    message: option.name + ' · ' + entry.result + ' → ' + result,
  }
}
