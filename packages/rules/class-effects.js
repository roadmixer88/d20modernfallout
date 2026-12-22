import { choseSkill, passiveSkillEffects } from './passive-skills.js'

// Passive bonuses are derived from the current class levels on every check.
// This keeps scaling features separate from player-edited skill modifiers.
// Core PDF pp. 180–181. Fallout PDF pp. 23, 28–30, 39–45.
export function classSkillEffects(character, skill) {
  const effects = passiveSkillEffects(character, skill)
  const add = (source, amount, type = 'untyped') => effects.push({ source, amount, type, circumstance: source })
  const { name, ability } = skill
  for (const hero of character.classes ?? []) {
    const level = hero.levels
    switch (hero.name) {
      case 'Field Medic':
        if (name === 'Treat Injury') add('Medical Specialist', level >= 8 ? 3 : level >= 5 ? 2 : 1, 'competence')
        break
      case 'Knight':
        if (level >= 2 && name === 'Repair') add('Technical Training', 2, 'competence')
        if (level >= 5 && hasChoice(character, 'Skill Specialization', name)) add('Skill Specialization', 2, 'competence')
        break
      case 'Vault Security Officer':
      case 'Peacekeeper':
        if (level >= 2 && ['Diplomacy', 'Gather Information'].includes(name)) add('Garner Trust · ' + hero.name, level)
        break
      case 'Old Ass Ghoul':
        if (level >= 2 && ['Investigate', 'Gather Information', 'Research'].includes(name)) add('Connections', 2, 'circumstance')
        if (level >= 7 && name === 'Barter') add('Barterer', 2, 'competence')
        if (level >= 8 && (['Sleight of Hand', 'Disable Device'].includes(name) ||
          hasChoice(character, 'Trickster', name))) add('Trickster', 2, 'competence')
        break
      case 'Chieftain':
        if (ability === 'WIS') add('Guided by Ancestors', 1)
        break
      case 'Wanderer':
        if (level >= 4 && ability === 'INT') add('Useful Information', 2, 'circumstance')
        if (level >= 5 && name === 'Survival') add('Survivalist', 2)
        break
      case 'Pack Alpha':
        if (level >= 5 && name === 'Survival') add('Predator', 2)
    }
  }
  return effects
}

// Discard exact copies of automatic bonuses from older custom conditions.
export function skillCheckEffects(character, skill, conditions) {
  const permanent = classSkillEffects(character, skill)
  const active = conditions
    .filter(({ source, value }) => !permanent.some(row =>
      row.source.toLowerCase() === source?.trim().toLowerCase() && row.amount === value))
    .map(({ source, value, bonusType }) => ({ source, amount: value, type: bonusType }))
  return [...active, ...permanent]
}

export function skillMastery(character, name) {
  // Fallout PDF p. 22 prohibits taking 10 or 20 on opposed Barter checks.
  if (name === 'Barter') return false
  if (choseSkill(character.talents, 'Cool Under Pressure', name)) return true
  return character.specialAbilities?.some(f =>
    (f.name === 'Skill Mastery' && f.option?.split(', ').includes(name)) ||
    (f.name === 'Medical Mastery' && name === 'Treat Injury'))
}

function hasChoice(character, name, choice) {
  return character.specialAbilities?.some(f => f.name === name && f.option === choice)
}

// Core PDF pp. 166–169. Compare the selected game item by its sheet name.
// A feat and the class feature recording the same choice give a single bonus.
export function classRollEffects(character, name) {
  const attack = []
  const damage = []
  const matches = value => value && value.toLowerCase() === name?.toLowerCase()
  const features = character.specialAbilities ?? []
  const selected = label => features.find(f => f.name?.toLowerCase() === label && matches(f.option))
  const focus = selected('weapon focus')
  const feat = character.feats?.some(f => (f.name === 'Weapon Focus' && matches(f.option)) ||
    matches(f.name.match(/^Weapon Focus \((.+)\)$/)?.[1]))
  if (focus || feat) attack.push(['Weapon Focus', 1])
  const specialization = selected('weapon specialization') ?? selected('weapon spec.')
  const levels = id => character.classes?.find(c => c.id === id)?.levels ?? 0
  if (selected('greater weapon focus') ||
    (focus?.classId === 'core.class.gunslinger' && levels(focus.classId) >= 8)) attack.push(['Greater Weapon Focus', 1])
  if (selected('greater weapon specialization') ||
    (specialization?.classId === 'core.class.soldier' && levels(specialization.classId) >= 8)) {
    damage.push(['Greater Weapon Specialization', 4])
  } else if (specialization) damage.push(['Weapon Specialization', 2])
  return { attack, damage }
}
