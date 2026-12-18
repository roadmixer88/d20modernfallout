import { checkModifier } from './dice.js'
import { featCount, hasMutation } from './passives.js'

// Core Rulebook PDF pp. 78–90 and Fallout d20 Rules PDF pp. 18–20.
// Only unconditional check bonuses belong here. They never increase ranks.
const skillFeats = new Map()
function register(feat, names, amount = 2) {
  for (const name of names) {
    if (!skillFeats.has(name)) skillFeats.set(name, [])
    skillFeats.get(name).push([feat, amount])
  }
}

register('Acrobatic', ['Jump', 'Tumble'])
register('Alertness', ['Listen', 'Spot'])
register('Animal Affinity', ['Handle Animal', 'Ride'])
register('Athletic', ['Climb', 'Swim'])
register('Attentive', ['Investigate', 'Sense Motive'])
register('Cautious', ['Demolitions', 'Disable Device'])
register('Confident', ['Gamble', 'Intimidate'])
register('Deceptive', ['Bluff', 'Disguise'])
register('Focused', ['Balance', 'Concentration'])
register('Gearhead', ['Computer Use', 'Repair'])
register('Guide', ['Navigate', 'Survival'])
register('Medical Expert', ['Craft (pharmaceutical)', 'Treat Injury'])
register('Meticulous', ['Forgery', 'Search'])
register('Nimble', ['Escape Artist', 'Sleight of Hand'])
register('Stealthy', ['Hide', 'Move Silently'])
register('Studious', ['Decipher Script', 'Research'])
register('Trustworthy', ['Diplomacy', 'Gather Information'])
register('Vehicle Expert', ['Drive', 'Pilot'])
register('Master Thief', ['Disable Device', 'Sleight of Hand'], 3)
register('Medic!', ['Treat Injury'])
register('Negotiator', ['Barter'])
register('Ranger', ['Knowledge (earth and life sciences)'])
register('Survivalist', ['Survival'])
register('Thief', ['Disable Device', 'Move Silently'])

// Future PDF pp. 205–210. Equal mutation bonuses apply once, including
// when one of the sources already has an award on the sheet.
const mutationSkills = new Map([
  ['Escape Artist', [10, 'Elasticity']],
  ['Climb', [4, 'Extra Arms']],
  ['Search', [2, 'Gazing Eye', 'Hypersensitivity']],
  ['Spot', [2, 'Gazing Eye', 'Hypersensitivity']],
  ['Listen', [2, 'Hypersensitivity']],
  ['Jump', [10, 'Leaper']],
  ['Swim', [4, 'Webbed Digits']],
  ['Balance', [2, 'Tail', 'Prehensile Tail']],
])

// Creation stores e.g. Creative (Perform String instruments, Perform Stand up).
// Level awards use a separate option field and the skill table spells it "stringed".
function normalize(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace('stringed instruments', 'string instruments')
}

export function choseSkill(records, source, name) {
  return records?.some(record => {
    const selection = record.name === source ? record.option :
      record.name?.startsWith(source + ' (') ? record.name.slice(source.length + 2, -1) : null
    return selection?.split(',').some(choice => normalize(choice) === normalize(name))
  })
}

function recordedBonus(character, skill, source) {
  // Some saves already have an award row (e.g. Savant or Windfall), or a
  // player's equivalent named entry. Preserve those, including custom notes.
  const entries = [...(character.skillModifiers?.[skill.id] ?? []), ...(skill.modifiers ?? [])]
  return entries.reduce((sum, entry) => {
    const label = entry.source ?? entry[0]
    if (entry.applies === false || label?.trim().toLowerCase() !== source.toLowerCase()) return sum
    return sum + Math.max(0, checkModifier(entry.amount ?? entry[1]) ?? 0)
  }, 0)
}

export function passiveSkillEffects(character, skill) {
  const effects = []
  const add = (source, full, type = 'untyped') => {
    const amount = full - recordedBonus(character, skill, source)
    if (amount > 0) effects.push({ source, amount, type })
  }
  const { name } = skill
  const [bonus, ...sources] = mutationSkills.get(name) ?? []
  const held = sources.filter(source => hasMutation(character, source))
  if (held.length) add(held.find(source => recordedBonus(character, skill, source)) ?? held[0], bonus, 'mutation')
  for (const [feat, amount] of skillFeats.get(name) ?? []) {
    if ((feat === 'Cautious' || (feat === 'Acrobatic' && name === 'Tumble')) && !(skill.ranks >= 1)) continue
    if (featCount(character, feat)) add(feat, amount)
  }
  if (name === 'Profession') add('Windfall', featCount(character, 'Windfall'))
  if (/^(Craft|Knowledge|Perform) \(/.test(name)) {
    for (const feat of ['Builder', 'Creative', 'Educated']) {
      if (choseSkill(character.feats, feat, name)) add(feat, 2)
    }
  }

  // Core pp. 27, 30 and Fallout p. 22. Legacy records can lack skillModifiers.
  const talent = source => character.talents?.some(t => t.name === source)
  if (name === 'Treat Injury' && talent('Healing Knack')) add('Healing Knack', 2)
  if (choseSkill(character.talents, 'Skill Emphasis', name)) add('Skill Emphasis', 3)
  if (choseSkill(character.talents, 'Savant', name)) {
    const smart = character.classes?.find(hero => ['Smart', 'Smart Hero'].includes(hero.name))
    if (smart) add('Savant', smart.levels)
  }
  if (name === 'Barter') {
    const second = talent('Wheel and Deal 2') || talent('Wheel and Deal 3')
    if (second || talent('Wheel and Deal 1')) add('Wheel and Deal 1', 1)
    if (second) add('Wheel and Deal 2', 1)
  }
  return effects
}
