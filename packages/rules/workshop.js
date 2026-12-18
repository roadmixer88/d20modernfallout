import { levelBenefits } from '../compendium/advancement.js'
import { startingSpecies } from '../compendium/character-creation.js'
import { getAbilityCheck } from './ability-check.js'
import { consumeRoll } from './activations.js'
import { checkModifier } from './dice.js'
import { featCount } from './passives.js'
import { signedModifier } from './skill-check.js'
import { combatActionBlock } from './total-defense.js'

export const workshops = ['Craft Cybernetics', 'Mastercrafter', 'Thrifty Mechanic']
// Future p. 13. Purchase DC increases by the grade itself.
export const mastercraftGrades = [3, 5, 10].map((craftDC, i) =>
  ({ bonus: i + 1, craftDC, xp: (i + 1) * 250 }))
export const improvements = ['Weapon attack', 'Weapon damage', 'Armor Defense', 'Device checks', 'Vehicle checks']
export const complexities = ['Simple', 'Moderate', 'Complex', 'Advanced']
export const crafts = ['Craft (electronic)', 'Craft (mechanical)', 'Craft (structural)']
const whole = n => Number.isSafeInteger(n) && n >= 0
const error = message => ({ error: message })
export const wealthBonus = character => checkModifier(character.saves.find(row => row[0] === 'Wealth')?.[1])

// Future pp. 21–22. Unspent XP expires at the next level. Only another
// Engineer level provides a new reserve. Confirm older saves' balance once.
export function craftReserve(character) {
  const engineer = character.classes?.find(c => c.name === 'Engineer')?.levels ?? 0
  const cap = engineer >= 5 && engineer <= 10 ? 100 * engineer : 0
  const saved = character.workshop?.reserve
  const level = character.level
  const balance = !cap ? 0 : !saved ? null : saved.engineer < engineer ? cap :
    saved.level === level ? Math.min(cap, saved.balance) : 0
  return { engineer, level, cap, balance }
}

// Apocalypse pp. 30, 60. Thrifty Mechanic reduces expenditure, not parts DC.
export function partsCost(character, skill, complexity, armor) {
  const n = complexities.indexOf(complexity)
  const repair = skill === 'Repair'
  const dc = (repair ? [10,20,30,40] : [15,25,35,50])[n]
  const base = (repair ? [1,3,6,10] : [3,5,10,20])[n]
  const discount = featCount(character, 'Thrifty Mechanic') ? Math.max(0, getAbilityCheck(character, 'INT', armor).modifier ?? 0) : 0
  return { dc, cost: Math.max(1, base - discount) }
}

// Core pp. 40, 92–95. Spending XP must preserve the current effective level.
export function xpFloor(character) {
  const adjustment = startingSpecies.find(row => row.name === character.species)?.effectiveCharacterLevelAdjustment
  const level = character.level + (adjustment ?? 0)
  if (character.effectiveLevel != null && character.effectiveLevel !== level) return undefined
  return levelBenefits.find(row => row.level === level)?.xp
}

function plan(character, draft) {
  const { feat, name, pl, dc, purchase, skill, improvement, bonus, hours, complexity, parts } = draft
  if (!workshops.includes(feat) || !featCount(character, feat) || !name?.trim()) return error('Choose an available feat and name the project.')
  const project = { feat, name: name.trim() }
  if (feat !== workshops[0] && (!whole(dc) || dc < 1)) return error('Enter the ordinary skill DC.')
  if (feat === workshops[2]) {
    if (![...crafts, 'Repair'].includes(skill) || !complexities.includes(complexity)) return error('Choose a parts task.')
    const type = skill === 'Repair' ? parts : skill === crafts[0] ? 'Electrical' : 'Mechanical'
    if (!['Mechanical', 'Electrical'].includes(type)) return error('Choose the predominant parts.')
    return { ...project, stage: 'parts', skill, dc, complexity, parts: type }
  }
  if (!whole(purchase) || !whole(pl) || pl > 7) return error('Enter a purchase DC and a 2277 Progress Level from 0 to 7.')
  if (pl >= 6 && !draft.access) return error('Confirm the PL 6 supply source or named PL 7 prototype with the GM.')
  if (feat === workshops[0]) return { ...project, pl, purchase, stage: 'purchase', skill: crafts[0], dc: 30, hours: 24 }
  const grade = mastercraftGrades.find(row => row.bonus === bonus)
  if (!crafts.includes(skill) || !improvements.includes(improvement) || !grade ||
      !Number.isFinite(hours * 2) || hours <= 0 || !whole(purchase + bonus)) return error('Enter one improvement, a Craft skill and the ordinary work time.')
  const quick = craftReserve(character).engineer >= 5
  return { ...project, pl, purchase: purchase + bonus, stage: 'purchase', skill, improvement, bonus,
    xp: grade.xp, dc: dc + grade.craftDC, hours: quick ? hours : hours * 2 }
}

// Future p. 13. A project stores its original terms, so retries cannot
// change the item, upgrade or skill after materials or XP have been spent.
export function workshopStep(character, action, roll, armor) {
  const { project: job } = character.workshop ?? {}
  const save = (project, message, actor = character, reserve = character.workshop?.reserve) =>
    ({ updated: { ...actor, workshop: { project, message, reserve } } })
  if (action.type === 'cancel') return save(null, 'Project closed. Resources already spent stay spent.')
  const block = combatActionBlock(character)
  if (block) return error(block)
  if (!job) {
    if (action.type !== 'plan') return error('Start a project first.')
    const project = plan(character, action)
    if (project.error) return project
    if (project.xp) {
      const reserve = craftReserve(character)
      if (reserve.balance === null) reserve.balance = action.balance
      if (!whole(reserve.balance) || reserve.balance > reserve.cap) return error('Check the available Craft XP Reserve.')
      return save(project, 'Project saved.', character, reserve)
    }
    return save(project, 'Project saved.')
  }
  if (action.type !== job.stage || !featCount(character, job.feat)) return error('This workshop action is unavailable.')
  const floor = xpFloor(character)
  const reserve = craftReserve(character)
  const amount = job.paid ? 0 : job.xp ?? 0
  const fromReserve = Math.min(amount, reserve.balance ?? 0)
  const cost = amount - fromReserve
  if (cost && (!whole(character.xp) || !whole(floor) || character.xp - cost < floor)) {
    return error('Keep at least ' + (floor ?? 'the current level minimum in') + ' XP after spending ' + cost + ' XP.')
  }
  const die = (label, dice, modifier = 0) => roll({ label, dice, modifier, rows: modifier ? [['Bonus', modifier]] : [] })
  if (job.stage === 'purchase') {
    const wealth = wealthBonus(character)
    const dc = job.purchase
    if (!whole(wealth)) return error('Record a Wealth bonus first.')
    if (!wealth && dc >= 10) return error('At Wealth +0 the purchase DC must be below 10.')
    if (job.retry && !action.waited) return error('Repeat the shopping time first.')
    const take = action.take ?? 0
    if (![0,10,20].includes(take) || (take && !wealth)) return error('Taking 10 or 20 is unavailable.')
    const gap = dc - wealth
    if (gap > 0 && (take ? take + wealth : die('Components · Wealth DC ' + dc, '1d20', wealth)) < dc) {
      return save({ ...job, retry: true }, 'Purchase failed. Repeat shopping time before retrying.')
    }
    const loss = Number(dc >= 15) + (gap > 10 ? die('Components · Wealth loss', gap > 15 ? '2d6' : '1d6') : Number(gap > 0))
    const next = Math.max(0, wealth - loss)
    const saves = character.saves.map(row => row[0] === 'Wealth' ?
      ['Wealth', signedModifier(next), [...(row[2] ?? [['Previous Wealth', row[1]]]), [job.name + ' components', signedModifier(next - wealth)]]] : row)
    return save({ ...job, stage: 'craft', retry: false }, 'Components acquired. Wealth ' + wealth + ' → ' + next + '.', { ...character, saves })
  }
  if (job.stage === 'parts') {
    const { dc, cost: spent } = partsCost(character, job.skill, job.complexity, armor)
    const count = action.count
    if (!whole(count) || count < spent) return error('Have at least ' + spent + ' matching parts available.')
    if (count <= job.failedAt) return error('Obtain another matching part before retrying.')
    if (die(job.parts + ' parts DC ' + dc, '1d20', count) < dc) {
      return save({ ...job, failedAt: count }, 'Parts check failed. Obtain an additional part before retrying.')
    }
    return save({ ...job, stage: 'craft', spent, count }, 'Parts ready. Spend ' + spent + ' on the following check.')
  }
  if (job.stage !== 'craft' || (job.hours && job.first === undefined && !action.waited)) return error('Confirm the elapsed work time first.')
  const { modifier, rows, targets } = action
  if (!Number.isSafeInteger(modifier)) return error('This skill is unavailable. Check training and ability scores.')
  const paid = cost ? { ...character, xp: character.xp - cost } : character
  // Core pp. 54–56. A failed Craft check consumes materials, so no Take 20.
  let failed = false
  const total = action.take10 ? 10 + modifier : roll({ label: job.skill + ' · DC ' + job.dc,
    dice: '1d20', modifier, rows, targets, onNatural: (_, jinxed) => { failed = jinxed } })
  if (!Number.isSafeInteger(total)) return error('The check could not be resolved.')
  const actor = consumeRoll(paid, targets)
  const success = !failed && total >= job.dc
  const outcome = (failed ? 'Failed by Jinx. ' : '') + job.skill + ' ' + total + ' vs DC ' + job.dc + '. '
  if (job.feat === workshops[0]) {
    if (job.skill === crafts[0]) return save({ ...job, skill: crafts[1], first: success }, outcome + 'Roll the mechanical check now.', actor)
    if (!job.first || !success) return save({ ...job, skill: crafts[0], first: undefined },
      outcome + 'Repeat both checks after another 24 hours. Keep the components.', actor)
    return save(null, job.name + ' completed. Record the attachment separately.', actor)
  }
  if (job.feat === workshops[1]) {
    reserve.balance -= fromReserve
    if (!success) return save({ ...job, paid: true, stage: 'purchase' },
      outcome + 'Materials lost. Buy replacements and repeat the work. XP already paid.', actor, reserve)
    return save(null, job.name + ' completed. Apply +' + job.bonus + ' to ' + job.improvement + ' on this item.', actor, reserve)
  }
  return save(null, job.name + ' · ' + outcome + (success ? 'Succeeded.' : 'Failed.') +
    ' Deduct ' + job.spent + ' ' + job.parts.toLowerCase() + ' parts from stock. ' + (job.count - job.spent) + ' left.', actor)
}
