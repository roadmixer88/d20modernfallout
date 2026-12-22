import { deathclawPath } from '../compendium/deathclaw-paths.js'
import { featCount } from './passives.js'
import { generalFeats } from '../compendium/feat-options.js'
import { characterSkills, levelSkillOptions } from '../compendium/skills.js'
import { getAbilityCheck } from './ability-check.js'
import { skillCheckEffects } from './class-effects.js'
import { conditionEffects } from './conditions.js'
import { checkModifier } from './dice.js'
import { skillCheck } from './skill-check.js'
import { maximumHp } from './character-totals.js'

const skillTarget = id => 'skill.' + id + '.check'
const effect = (target, value, bonusType) => bonusType ? { target, value, bonusType } : { target, value }
const bonuses = (targets, amount, type) => targets.map(target => effect(target, amount, type))
const combatLimit = { period: 'combat', uses: 1 }
const source = page => 'Fallout d20 Rules.pdf · PDF ' + page
const slug = name => (deathclawPath({ name })?.original ?? name).toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// FALLOUT-36, Fallout d20 Rules PDF p. 17. Count from acquisition, so a
// harvest taken a day late still leaves six days to the next crop.
const { intervalDays, firstHarvestDelayDays, fruitDice } = generalFeats.find(row => row.name === 'Bonsai').harvest
const crops = days => days < firstHarvestDelayDays ? 0 : 1 + Math.floor((days - firstHarvestDelayDays) / intervalDays)

function bonsaiTrees(sheet) {
  const count = featCount(sheet, 'Bonsai')
  return Array.from({ length: count }, (_, index) => {
    const id = 'fallout.perk.bonsai' + (index ? '-' + (index + 1) : '')
    const key = 'growth:' + id
    const name = count > 1 ? 'Bonsai · Tree ' + (index + 1) : 'Bonsai'
    return { id, name, key, days: sheet.abilityUses?.[key] ?? 0 }
  })
}

export function growBonsai(sheet, uses, days) {
  const trees = bonsaiTrees(sheet)
  for (const key of Object.keys(uses)) {
    if (key.startsWith('week:fallout.perk.bonsai')) delete uses[key] // Retire legacy weekly limits.
    if (/^(growth|harvest):fallout\.perk\.bonsai/.test(key) && !trees.some(tree => tree.id === key.split(':')[1])) delete uses[key]
  }
  for (const tree of trees) uses[tree.key] = tree.days + days
}

// Fallout d20 Rules PDF pp. 20–21, FALLOUT-26. The player confirms a whole
// fruit has been eaten. The outcome is not visible until the d12 is rolled.
export function rollFruit(ability, roll) {
  const result = roll({ label: ability.name, dice: '1d12' })
  if (result >= 3 && result <= 6) return { ...ability, healDice: (result - 2) + 'd8+1' }
  const timed = (label, effects) => ({ ...ability, name: ability.name + ' · ' + label, effects, duration: 'manual' })
  if (result === 7) return timed('Black and white darkvision for 3 hours', [])
  if (result === 10) return timed('Stealth for 1 hour', bonuses(['skill.hide.check', 'skill.move-silently.check'], 5, 'circumstance'))
  const stat = { 1: 'Charisma', 2: 'Constitution', 8: 'Dexterity', 9: 'Intelligence', 11: 'Strength', 12: 'Wisdom' }[result]
  return timed(stat + ' for 5 minutes', [effect('ability.' + stat.toLowerCase() + '.score', 5, 'enhancement')])
}

// Scribe 8 adds a check bonus, while the two inspiration abilities use ranks.
// Knowledge has no armor penalty. Use the saved and temporary INT modifiers.
function technologyBonus(character) {
  const skill = characterSkills(character).find(s => s.id === 'core.skill.knowledge-technology')
  if (!skill) return null
  const modifiers = character.skillModifiers?.[skill.id] ?? []
  const targets = ['skill.check', skillTarget('knowledge-technology'), 'roll.all', 'roll.d20']
  const conditions = conditionEffects(character, targets, scope => scope.skill === 'knowledge-technology' &&
    Object.keys(scope).every(key => key === 'skill' || key.startsWith('duration')))
  const effects = skillCheckEffects(character, skill, conditions)
  const manual = []
  for (const entry of modifiers) {
    if (entry.source === 'Occupation competence bonus') effects.push({ ...entry, type: 'competence' })
    else manual.push(entry)
  }
  return checkModifier(skillCheck(skill, manual, getAbilityCheck(character, 'INT').rows.slice(1), effects).total)
}

export function falloutActivations(character) {
  const result = []
  const matches = (prefix, name) => item => item.id ? item.id === prefix + slug(name) : item.name === name
  const talent = name => character.talents?.some(matches('fallout.talent.', name))
  const level = name => character.classes?.find(matches('fallout.class.', name))?.levels ?? 0
  const ranks = name => Math.floor(character.skills?.find(matches('core.skill.', name))?.ranks ?? 0)
  function add(owner, page, name, description, duration, effects, extras = {}) {
    const entry = { id: 'fallout.' + slug(owner) + '.' + slug(name), name, source: source(page) + ' · ' + owner,
      description, duration, effects, ...extras }
    if (duration === 'round' && !entry.rounds) {
      entry.disabled = 'The listed duration rounds down to zero. Check the duration with the GM.'
    }
    result.push(entry)
  }

  const feat = name => featCount(character, name)
  if (feat('Better Criticals')) add('Perk', '17', 'Better Criticals', 'Add once after confirming a critical hit. Do not multiply this bonus.',
    'roll', [effect('damage.roll', 0)], { extraDamageDice: 1 })
  if (feat('Death Sense')) add('Perk', '17', 'Death Sense', 'Notice a creature using Move Silently or Hide.',
    'roll', bonuses(['skill.listen.check', 'skill.spot.check'], 5))
  if (feat('Ghost')) add('Perk', '18', 'Ghost', 'Move silently in poor light or after sunset.',
    'roll', [effect('skill.move-silently.check', 2)])
  if (feat('Harmless')) add('Perk', '18', 'Harmless', 'Pick a pocket with Sleight of Hand.',
    'roll', [effect('skill.sleight-of-hand.check', 2)])
  if (feat('Living Anatomy')) add('Perk', '18', 'Living Anatomy', 'Against a living target only.',
    'roll', [effect('damage.roll', 2)])
  if (feat('Loner')) add('Perk', '18', 'Loner', 'While away from allies. End when you rejoin them.',
    'manual', bonuses(['attack.roll', 'damage.roll', 'skill.check', 'initiative.check'], 1, 'circumstance'))
  if (feat('Pyromaniac')) add('Perk', '19', 'Pyromaniac', 'Only on a qualifying fire damage roll.',
    'roll', [effect('damage.roll', 0)], { extraDamageDice: 1 })
  if (feat('Rad Resistance')) add('Perk', '19', 'Rad Resistance', 'Use the Fortitude versus radiation roll.',
    'roll', [effect('save.radiation', Math.min(2, feat('Rad Resistance')))])
  if (feat('Snake Eater')) add('Perk', '20', 'Snake Eater', 'Use the Fortitude versus poison roll.',
    'roll', [effect('save.poison', 2 * Math.min(2, feat('Snake Eater')))])
  if (feat('Stonewall')) add('Perk', '20', 'Stonewall', 'Resist a bull rush.',
    'roll', bonuses(['ability.STR.check', 'ability.DEX.check'], 2, 'stability'))
  if (feat('Stunt Man')) add('Perk', '20', 'Stunt Man', 'Reduce incoming damage from a fall or explosion.',
    'damage', [effect('stat.damage-reduction', 1)], { effectDice: '1d6' })
  for (const { id, name, days } of bonsaiTrees(character)) {
    const remaining = firstHarvestDelayDays + crops(days) * intervalDays - days
    const next = 'Next harvest in ' + remaining + (remaining === 1 ? ' day.' : ' days.')
    add('Perk', '17 · FALLOUT-36', name, 'Roll ' + fruitDice + ' once per harvest. Unclaimed harvests accumulate every seven in-game days. ' + next,
      'instant', [], { id, outcomeDice: [{ label: 'Fruit harvested', dice: fruitDice }], clocks: ['day', 'week'],
        disabled: days < firstHarvestDelayDays ? 'The first crop is still growing.' : undefined,
        limit: { period: 'harvest', uses: crops(days) } })
  }
  if (feat('Way of the Fruit')) add('Perk', '20–21 · FALLOUT-26', 'Way of the Fruit',
    'Use after eating a whole fruit. Roll 1d12 for the outcome. End a timed effect when its stated duration elapses.',
    'instant', [], { fruit: true, disabled: maximumHp(character) == null || !Number.isSafeInteger(character.hp)
      ? 'Record current and maximum HP first.' : character.hp < -9 ? 'This character cannot eat a fruit.' : undefined })

  if (talent('Big Bully 2') || talent('Big Bully 3')) {
    const strength = getAbilityCheck(character, 'STR').modifier
    add('Strong', '21', 'Big Bully 2', 'Add your Strength bonus to your next Intimidate check.',
      'roll', [effect(skillTarget('intimidate'), Math.max(0, strength))],
      strength > 0 ? {} : { disabled: 'No positive Strength bonus.' })
  }
  const tier = [3, 2, 1].find(n => talent('Hellfire and Brimstone ' + n))
  if (tier) {
    const amount = tier === 3 ? 4 : tier
    add('Dedicated', '22', 'Hellfire and Brimstone ' + tier,
      'Fellow followers gain +' + amount + ' on attacks and saves. End when they no longer qualify.' +
        (tier === 3 ? ' Opposing adherents take −2 on attacks and saves at the table.' : ''),
      'manual', bonuses(['attack.roll', 'save.all'], amount, 'circumstance'), { recipient: 'ally', maxTargets: 99 })
  }

  if (level('Paladin') >= 4) {
    for (const [mode, range, amount, cost] of [['Standard', 20, 1, 0], ['Extended', 30, 1, 1], ['Enhanced', 20, 2, 1]]) {
      add('Paladin', '24–25', 'Command Aura · ' + mode,
        'Allies within ' + range + ' ft. gain +' + amount + ' on attacks, skills and saves. ' +
        'Selected Knights count as retainers and gain an additional +1. End when out of range.',
        'combat', bonuses(['attack.roll', 'skill.check', 'save.all'], amount),
        { group: 'fallout.paladin.command-aura', cost, recipient: 'ally', maxTargets: 99, knightRetainers: true })
    }
  }

  const scribe = level('Scribe')
  if (scribe) {
    const amount = scribe >= 7 ? 4 : 2
    add('Scribe', '25–26', 'Repair Bonus', 'Apply +' + amount + ' competence to a temporary repair.',
      'roll', [effect(skillTarget('repair'), amount, 'competence')])
  }
  if (scribe >= 8) {
    const amount = technologyBonus(character)
    const targets = levelSkillOptions(character).filter(s => s.name.startsWith('Craft (') || ['Research', 'Repair'].includes(s.name))
      .map(s => skillTarget(s.id.split('.').at(-1)))
    add('Scribe', '25–26', 'Competence', 'Add your Knowledge (technology) modifier to the next Craft, Repair or Research check.',
      'roll', bonuses(targets, amount ?? 0), { cost: 1, ...(amount == null && { disabled: 'Record Knowledge (technology) first.' }) })
  }

  for (const [owner, minimum, page] of [['Overseer', 1, '27'], ['Chieftain', 2, '39–40']]) {
    if (level(owner) < minimum) continue
    const amount = Math.floor(1.5 * level(owner))
    add(owner, page, 'Persuasive Argument', 'Add +' + amount + ' to your next Bluff, Diplomacy or Gamble check.',
      'roll', bonuses(['bluff', 'diplomacy', 'gamble'].map(skillTarget), amount), { cost: 1 })
  }

  const ghoul = level('Old Ass Ghoul')
  if (ghoul) {
    add('Old Ass Ghoul', '29–30', 'Remember', 'Add +' + ghoul + ' to one skill check.',
      'roll', [effect('$choice', ghoul)], { choice: 'skill', cost: 1 })
  }
  if (ghoul >= 5) add('Old Ass Ghoul', '29–30', 'Familiar Face', 'Make a memorable impression.',
    'instant', [], { check: { ability: 'CHA', dc: 20 } })
  if (ghoul >= 10) add('Old Ass Ghoul', '29–30', 'Instant Recall', 'Recall up to a paragraph or a ten-digit code.',
    'instant', [], { cost: 1 })

  const officer = level('Vault Security Officer')
  if (officer >= 7) add('Vault Security Officer', '28', 'Aura of Authority',
    officer >= 10 ? 'Roll the maximum number of opponents stunned and duration.' : 'Stun one opponent.',
    'instant', [], { cost: 1, outcomeDice: [
      ...(officer >= 10 ? [{ label: 'Opponents', dice: '1d4' }] : []), { label: 'Rounds stunned', dice: '1d6' },
    ] })
  if (level('Chieftain') >= 10) add('Chieftain', '39–40', 'Ancestral Heritage', 'Stun opponents with fewer than 6 Hit Dice.',
    'instant', [], { cost: 1, outcomeDice: [{ label: 'Rounds stunned', dice: '1d6' }] })

  const scourge = level('Scourge of the Wastes')
  if (scourge >= 4) {
    add('Scourge of the Wastes', '31–32', 'Ambush',
      'After hiding successfully before combat and remaining unseen, gain +2 on attacks and damage for the free attack round.',
      'round', bonuses(['attack.roll', 'damage.roll'], 2), { rounds: 1 })
  }
  if (scourge >= 8) {
    const amount = ranks('Intimidate')
    add('Scourge of the Wastes', '31–32', 'Increase Defense', 'Add your Intimidate ranks to Defense for this combat.',
      'combat', [effect('defense.total', amount)], { cost: 1, ...(!amount && { disabled: 'Requires Intimidate ranks.' }) })
  }

  for (const [owner, minimum, name, page] of [['Commander', 1, 'Tactical Bonus', '32–33'],
    ['Enclave Enhanced Deathclaw', 4, 'Tactical Aid', '45']]) {
    const n = level(owner)
    if (n < minimum) continue
    const scopes = owner === 'Commander' && n >= 8 ? [false, true] : [false]
    for (const all of scopes) for (const attack of [true, false]) {
      const mode = attack ? 'Attack' : 'Defense'
      const description = all ? 'Full-round action. Include yourself and all allies in sight and voice range.'
        : 'Attack action. Choose one other ally in sight and voice range.'
      add(owner, page, name + ' · ' + mode + (all ? ' · All' : ''), description + ' Grant +' + n + ' to ' + (attack ? 'attacks.' : 'Defense.'),
        'round', [effect(attack ? 'attack.roll' : 'defense.total', n, attack ? 'competence' : 'dodge')],
        { group: 'fallout.' + slug(owner) + '.tactics', rounds: Math.floor(n / 2),
          recipient: all ? 'either' : 'ally', includeSelf: all, fullRound: all, maxTargets: all ? 99 : 1 })
    }
  }

  for (const owner of ['Master Tech', 'Cult of Tech']) {
    const n = level(owner)
    const cult = owner === 'Cult of Tech'
    const page = cult ? '34–35' : '36–37'
    if (n >= (cult ? 2 : 1)) {
      const amount = !cult && n >= 7 ? 4 : 2
      add(owner, page, 'Bless Machine', 'Attack action. Apply the full +' + amount +
        ' to one eligible attack profile. Resolve distributed or equipment bonuses at the table.',
        'round', [effect('$choice', amount)], { choice: 'attack', rounds: Math.floor(n / 2) })
    }
    if (n >= (cult ? 4 : 2)) {
      const cap = cult ? (n >= 10 ? 10 : n >= 7 ? 6 : 1) : n >= 4 ? 6 : 1
      const name = cult ? (cap === 10 ? 'Inspire Masses' : cap === 6 ? 'Inspire Many' : 'Inspire One') : 'Inspired by Tech'
      add(owner, page, name, 'Move action. ' + (cap > 1 ? 'Roll 1d' + cap + ' for the number of allies.' : 'Choose one other hero.') +
        ' Grant +2 on skill checks for rounds equal to your Knowledge (technology) ranks.',
        'round', [effect('skill.check', 2)], { rounds: ranks('Knowledge (technology)'), recipient: 'ally', maxTargets: cap,
          ...(cap > 1 && { targetDice: '1d' + cap }) })
    }
    if (cult && n >= 5) {
      const dice = n >= 8 ? '1d6' : '1d4'
      add(owner, page, 'Tech Fear', 'At the start of combat, roll Knowledge (technology) to stun opponents.',
        'instant', [], { check: { skill: 'knowledge-technology', dc: 20 }, limit: combatLimit,
          outcomeDice: [{ label: 'Opponents', dice }, { label: 'Rounds stunned', dice }] })
    }
  }

  const warlord = level('Warlord')
  if (warlord >= 4) {
    const cap = warlord >= 10 ? 12 : warlord >= 7 ? 8 : 4
    add('Warlord', '35–36', cap === 12 ? 'Marshall Army' : cap === 8 ? 'Marshall Force' : 'Marshall Troops',
      'Attack action. Up to ' + cap + ' troops gain +1 morale on attacks, damage and saves, plus 5 ft. of movement.',
      'round', [...bonuses(['attack.roll', 'damage.roll', 'save.all'], 1, 'morale'), effect('movement.speed', 5)],
      { rounds: Math.floor(warlord / 2), recipient: 'ally', maxTargets: cap })
  }

  const raider = level('Raider Ringleader')
  if (raider) {
    const amount = Math.floor(ranks('Intimidate') / 2)
    for (const [minimum, name, target] of [[1, 'Violence Through Fear', 'attack.roll'], [2, 'Protection Through Fear', 'defense.total']]) {
      if (raider >= minimum) add('Raider Ringleader', '37–38', name,
        'Only against the opponent you intimidated. End before switching opponents.',
        'combat', [effect(target, amount)], { limit: combatLimit, ...(!amount && { disabled: 'Requires at least two Intimidate ranks for a bonus.' }) })
    }
    if (raider >= 5) {
      const amount = raider >= 8 ? 2 : 1
      add('Raider Ringleader', '37–38 · FALLOUT-31', 'Rule Through Fear',
        'Attack action. Allies who hear you gain +' + amount + ' morale on attack rolls, damage rolls and saves.',
        'round', bonuses(['attack.roll', 'damage.roll', 'save.all'], amount, 'morale'),
        { rounds: Math.floor(raider / 2), recipient: 'ally', maxTargets: 99 })
    }
  }

  const shaman = level('Shaman')
  if (shaman >= 2) add('Shaman', '38–39', 'Herbal Expert', 'Gain +2 on the next herbal Craft (pharmaceutical) or Treat Injury check.',
    'roll', bonuses(['craft-pharmaceutical', 'treat-injury'].map(skillTarget), 2, 'circumstance'))
  if (shaman >= 4) add('Shaman', '38–39', 'Inspire', 'Full-round action. Grant +2 morale to skill checks and saving throws.',
    'round', bonuses(['skill.check', 'save.all'], 2, 'morale'), { fullRound: true, recipient: 'either', maxTargets: shaman >= 7 ? 2 : 1, rounds: Math.floor(shaman / 2) })
  if (shaman >= 5) add('Shaman', '39 · FALLOUT-32', 'Herbal Master',
    'After a successful Treat Injury check to restore HP, spend one Healing Powder for 1d8 extra healing. Once per patient per 24 hours.',
    'instant', [], { recipient: 'either', requiresItem: 'Healing Powder', chemical: true, patientLimit: true, healDice: '1d8' })
  if (shaman >= 8) {
    const heal = ranks('Knowledge (theology and philosophy)')
    add('Shaman', '38–39', 'Spirit Healing', 'Restore HP equal to your Knowledge (theology and philosophy) ranks.',
      'instant', [], { recipient: 'either', heal, limit: { period: 'day', uses: 2 },
        ...(!heal && { disabled: 'Requires Knowledge (theology and philosophy) ranks.' }) })
    add('Shaman', '38–39', 'Spirit Healing · Cure Poison', 'Remove one active Poison or Poisoned condition.',
      'instant', [], { recipient: 'either', removeCondition: 'Poisoned', limit: { period: 'day', uses: 4 } })
  }
  if (shaman >= 10) add('Shaman', '38–39', 'Miracle', 'Spend an action point to add 3d6 to a skill check.',
    'roll', [effect('$choice', 1)], { choice: 'skill', cost: 1, effectDice: '3d6', limit: { period: 'week', uses: 1 } })

  for (const [owner, minimum, page] of [['Hunter/Warrior', 4, '40–42'], ['Pack Alpha', 2, '44']]) {
    const n = level(owner)
    if (n < minimum) continue
    const amount = owner === 'Hunter/Warrior' && n >= 7 ? 4 : 2
    add(owner, page, 'Hunting Call', 'Full-round action. Gain +' + amount + ' on one hunting Survival check outside combat.',
      'roll', [effect(skillTarget('survival'), amount, 'circumstance')], { fullRound: true })
    add(owner, page, owner === 'Hunter/Warrior' ? 'War Cry' : 'Growl',
      'Full-round action. Gain +' + amount + ' on saves and damage rolls for half your class level in rounds.',
      'round', bonuses(['save.all', 'damage.roll'], amount), { fullRound: true, rounds: Math.floor(n / 2), limit: combatLimit })
  }

  const den = level('Den Leader')
  if (den) {
    const saliva = { recipient: 'either', targetSpecies: 'Deathclaw', group: 'fallout.den-mother.healing-saliva',
      limit: { period: 'day', uses: den } }
    add('Den Leader', '43–44', 'Healing Saliva', 'Restore 1d8 HP to a Deathclaw. Poison cures share this daily allowance.',
      'instant', [], { ...saliva, healDice: '1d8' })
    add('Den Leader', '43–44', 'Healing Saliva · Cure Poison',
      'Remove one active Poison or Poisoned condition on a Deathclaw. Healing shares this daily allowance.',
      'instant', [], { ...saliva, removeCondition: 'Poisoned' })
  }
  if (den >= 5) add('Den Leader', '43–44', 'Protect the Brood', 'While a brood member is attacked, gain +2 to attacks and damage. End when the threat ends.',
    'manual', bonuses(['attack.roll', 'damage.roll'], 2))
  return result
}
