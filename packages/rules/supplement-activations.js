import { getAbilityCheck } from './ability-check.js'
import { conditionTotal } from './conditions.js'
import { checkModifier } from './dice.js'
import { startingSpecies } from '../compendium/character-creation.js'
import { masterDefenderBonus } from './total-defense.js'
import { featCount } from './passives.js'
import { mutationBoosts } from './unarmed.js'
import { activeOath } from './allegiances.js'

const effect = (target, value, bonusType) => bonusType ? { target, value, bonusType } : { target, value }
const skill = (id, value, type) => effect('skill.' + id + '.check', value, type)
const defense = (value, type) => effect('defense.total', value, type)
const day = uses => ({ period: 'day', uses })
const oneRound = { duration: 'round', rounds: 1 }
const tracking = { group: 'tracking.double-speed' }
const tier = (level, second, third) => level >= third ? 3 : level >= second ? 2 : 1
const future = 'D20 Future.pdf'
const apocalypse = 'd20_Apocalypse.pdf'

// Do not treat similarly named doses or withdrawal effects as status conditions.
export function matchingCondition(sheet, ability) {
  if (!ability.removeCondition) return
  const names = [ability.removeCondition.toLowerCase()]
  if (ability.removeCondition === 'Poisoned') names.push('poison')
  return sheet.conditions?.find(row => (row.kind === 'surgical-fatigue' && ability.removeCondition === 'Fatigued') ||
    ((row.kind === 'ability' || (row.kind === 'custom' && row.active !== false)) &&
    names.includes(row.name?.trim().toLowerCase())))
}

// Resolve class levels afresh for every activation. Situations such as trap
// attacks and scavenging are declared by the player, never inferred from a roll.
export function supplementActivations(character) {
  const result = []
  function from(id, name, book, pages) {
    const level = character.classes?.find(c => c.id ? c.id === id : c.name === name)?.levels ?? 0
    const prefix = id.replace('.class.', '.rule.') + '-'
    const source = book + ' · PDF ' + pages
    function add(key, name, description, effects, options) {
      result.push({ id: prefix + key, name, source, description, effects, duration: 'roll', ...options })
    }
    return { level, add, half: Math.floor(level / 2) }
  }

  const ambassador = from('future.class.ambassador', 'Ambassador', future, 'p. 18')
  const allegiance = activeOath(character)
  if (allegiance) {
    result.push({
      id: 'future.feat.oathbound-attack', name: 'Oathbound · Opponent', source: future + ' · PDF p. 14',
      description: 'Make an attack against an opponent who does not share ' + allegiance + '.',
      duration: 'roll', effects: [effect('attack.roll', 1)],
    })
    // Future p. 14 replaces the base +2. Core p. 29 adds one per talent.
    const improved = character.talents?.filter(t => t.name === 'Improved Aid Another' || t.id === 'core.talent.improved-aid-another').length ?? 0
    for (const [label, target] of [['Attack','attack.roll'], ['Defense','defense.total'], ['Skill','$choice']]) {
      result.push({
        id: 'future.feat.oathbound-aid-' + label.toLowerCase(), name: 'Oathbound · Aid ' + label,
        source: future + ' · PDF p. 14 and Core p. 29', recipient: 'ally', allegiance,
        group: 'core.improved-aid-another', description: 'After successful aid, choose an ally who shares ' + allegiance + '.',
        ...(label === 'Skill' ? { duration: 'roll', choice: 'skill' } : oneRound),
        effects: [effect(target, 3 + improved, 'circumstance')],
      })
    }
  }
  if (featCount(character, 'Mounted Combat')) result.push({
    id: 'apocalypse.feat.mounted-combat', name: 'Mounted Combat', source: apocalypse + ' · PDF p. 59',
    description: 'When your mount is hit, roll Ride to beat the attack total. A tie leaves the hit in place.',
    input: { label: 'Attack total against mount', min: Number.MIN_SAFE_INTEGER, max: Number.MAX_SAFE_INTEGER - 1 },
    check: { skill: 'ride' }, duration: 'instant', effects: [], limit: { period: 'round', uses: 1 },
  })
  if (ambassador.level >= 2) ambassador.add('open-arms', 'Open Arms',
    'Use Diplomacy with a party that recognizes your credentials while you maintain allegiance.',
    [skill('diplomacy', ambassador.half, 'competence')]) // FUTURE-08
  if (ambassador.level >= 7) ambassador.add('restricted-access', 'Restricted Access',
    'For a source recognizing your affiliation, use Research or a Computer Use check against security.',
    [skill('computer-use', 5), skill('research', 5)])

  const dread = from('future.class.dreadnought', 'Dreadnought', future, 'p. 21')
  if (dread.level >= 1) dread.add('stability', 'Stability',
    'Resist a trip, overrun, knockdown or bull rush with a Strength or Dexterity check.',
    [effect('ability.STR.check', 4, 'stability'), effect('ability.DEX.check', 4, 'stability')])
  if (dread.level >= 2) {
    dread.add('ability-surge', 'Ability Surge',
      'Free action. Fatigue follows for the same number of rounds unless you spend 1 AP when the surge ends.',
      [effect('ability.strength.score', 8, 'morale'), defense(-2)], {
        duration: 'round', rounds: dread.level, limit: day(tier(dread.level, 5, 8)),
        fatigue: dread.level, avoidFatigue: true,
      })
    dread.add('steamroller', 'Steamroller', 'Trip a foe blocking your overrun.', [effect('ability.STR.check', 2)])
  }
  if (dread.level >= 4) dread.add('master-defender', 'Master Defender',
    'Use while fighting defensively in medium, heavy or powered armor. Total Defense adds this bonus automatically.',
    [defense(masterDefenderBonus(dread.level))], oneRound)

  const engineer = from('future.class.engineer', 'Engineer', future, 'pp. 22–23')
  if (engineer.level) {
    const bonus = tier(engineer.level, 4, 7)
    const kit = { group: 'future.engineer.improve-kit' }
    engineer.add('improve-kit-basic', 'Improve Kit · Basic',
      'Use a mastercraft basic kit on a matching Repair check.', [skill('repair', bonus, 'equipment')], kit)
    engineer.add('improve-kit-electrical', 'Improve Kit · Deluxe electrical',
      'Use a matching deluxe kit. The Repair bonus replaces the standard kit bonus.',
      [skill('repair', bonus + 2, 'equipment'), skill('craft-electronic', bonus, 'equipment')], kit)
    engineer.add('improve-kit-mechanical', 'Improve Kit · Deluxe mechanical',
      'Use a matching deluxe kit. The Repair bonus replaces the standard kit bonus.',
      [skill('repair', bonus + 2, 'equipment'), skill('craft-mechanical', bonus, 'equipment'),
        skill('craft-structural', bonus, 'equipment')], kit)
  }

  const ruins = from('future.class.explorer', 'Ruins Explorer', future, 'pp. 25–26')
  if (ruins.level) {
    const history = character.skills?.some(s => (s.id === 'core.skill.knowledge-history' ||
      s.name === 'Knowledge (history)') && s.ranks >= 5)
    const check = { ability: 'INT', bonus: ruins.level + (history ? 2 : 0) }
    ruins.add('explorer-lore', 'Explorer Lore',
      'Roll Intelligence plus class level and +2 for at least 5 Knowledge (history) ranks. Required for magic and psionic items. Never take 20.',
      [], { duration: 'instant', check })
    ruins.add('explorer-lore-take-10', 'Explorer Lore · Take 10',
      'Ordinary lore only, when free of threats and distractions. Use 10 plus the same modifiers as a rolled check.',
      [], { duration: 'instant', check: { ...check, take10: true } }) // FUTURE-11
  }
  if (ruins.level >= 2) {
    ruins.add('resolve', 'Resolve', 'Apply to a save against fear. Resist intimidation already includes this bonus.',
      [effect('save.fear', ruins.half, 'morale')])
    ruins.add('skilled-searcher', 'Skilled Searcher', 'Actively search for traps or secret doors.', [skill('search', ruins.half)])
  }
  if (ruins.level >= 4) {
    const bonus = tier(ruins.level, 7, 10)
    ruins.add('trap-sense', 'Trap Sense',
      'Against traps only. End when the trap is resolved. Also applies to damaged structure mishaps with Mishap Sense.',
      [defense(bonus, 'dodge'), effect('save.reflex', bonus)], { duration: 'manual' })
  }
  if (ruins.level >= 5) ruins.add('extra-step', 'Extra Step',
    'Free action on your turn. Take one extra 5-foot step without provoking.',
    [], { duration: 'instant', cost: ruins.level >= 10 ? 0 : 1 })

  const officer = from('future.class.field-officer', 'Field Officer', future, 'p. 27')
  if (officer.level) {
    const reputation = checkModifier(character.saves?.find(([label]) => label === 'Reputation')?.[1])
    const rep = Math.max(0, (reputation ?? 0) + conditionTotal(character, 'stat.reputation'))
    const charisma = getAbilityCheck(character, 'CHA').modifier
    const cha = Math.max(0, charisma ?? 0)
    const august = officer.level >= 5
    const amount = august ? rep + cha : Math.max(rep, cha)
    officer.add('leadership', august ? 'August Leadership' : 'Leadership',
      'Aid one ally who can see, hear and understand you. Roll Diplomacy DC 10 without taking 10 or 20.',
      [effect('$choice', amount, 'competence')], {
        recipient: 'ally', maxTargets: 1, choice: 'skill', check: { skill: 'diplomacy', dc: 10 },
        disabled: reputation == null || charisma == null ? 'Record Reputation and Charisma first.'
          : !amount ? 'No positive Charisma or Reputation bonus.' : undefined,
      })
    if (officer.level >= 2) officer.add('uncanny-survival', 'Uncanny Survival',
      'Declare at the start of your turn. Applies to all Defense until your next round of actions.',
      [defense(officer.half)], { ...oneRound, limit: day(1) }) // FUTURE-20
    if (officer.level >= 4) {
      const mastery = officer.level >= 7
      const name = mastery ? 'Tactical Mastery' : 'Tactical Expertise'
      const action = mastery ? 'Attack action.' : 'Full-round action.'
      const description = action + ' Allies must see, hear and understand you. Roll Knowledge (tactics) against DC 15 + the number of allies.'
      const options = { ...oneRound, fullRound: !mastery, recipient: 'ally', maxTargets: 99, group: 'future.field-officer.tactics',
        disabled: rep ? undefined : 'Requires a positive Reputation bonus.',
        check: { skill: 'knowledge-tactics', dc: 15, perTarget: 1 } }
      officer.add('tactical-expertise-attack', name + ' · Attack', description, [effect('attack.roll', rep, 'competence')], options)
      officer.add('tactical-expertise-defense', name + ' · Defense', description, [defense(rep, 'dodge')], options)
    }
    if (officer.level >= 8) {
      for (const condition of ['Cowering', 'Dazed', 'Fatigued', 'Nauseated', 'Panicked', 'Shaken', 'Stunned']) {
        officer.add('commanding-presence-' + condition.toLowerCase(), 'Commanding Presence · ' + condition,
          'Attack action. Remove ' + condition + ' from one ally who can see, hear and understand you.',
          [], { duration: 'instant', recipient: 'ally', removeCondition: condition, check: { skill: 'diplomacy', dc: 20 } })
      }
    }
  }

  const swindler = from('future.class.swindler', 'Swindler', future, 'p. 31')
  if (swindler.level >= 2) swindler.add('thousand-faces', 'Thousand Faces',
    'Roll the time needed to don a disguise.',
    [], { duration: 'instant', outcomeDice: [{ label: 'Minutes', dice: '1d4' }] })
  if (swindler.level >= 4) swindler.add('fortunes-favor', 'Fortune’s Favor',
    'On your turn, replace the Dodge feat bonus until just before your next turn. Other dodge bonuses still apply.',
    [defense(2 * tier(swindler.level, 7, 10), 'luck')], { ...oneRound, cost: 1 }) // FUTURE-19

  const tech = from('future.class.technosavant', 'Technosavant', future, 'p. 33')
  if (tech.level >= 2) tech.add('technophile', 'Technophile',
    'Identify unfamiliar technology or alien artifacts.', [skill('knowledge-technology', tech.half)])
  if (tech.level >= 4) tech.add('skilled-salvager', 'Skilled Salvager',
    'Use Salvage on a destroyed vehicle, mecha, starship, robot or cybernetic attachment.', [skill('search', tech.half, 'competence')])
  if (tech.level >= 5) {
    const dice = tech.level >= 8 ? 2 : 1
    tech.add('down-with-robots', 'Down with Robots', 'Only against robots. End before changing targets.',
      [effect('attack.grapple.roll', 4 * dice)], { duration: 'manual', extraDamageDice: dice })
  }
  if (tech.level >= 7) tech.add('super-cybersurgeon', 'Super Cybersurgeon', 'Perform cybernetic surgery.',
    [skill('treat-injury', 4, 'competence')])

  const tracer = from('future.class.tracer', 'Tracer', future, 'pp. 34–35')
  if (tracer.level) {
    const species = character.specialAbilities?.find(f => f.id === 'future.rule.tracer-target-species' ||
      f.name === 'Target Species')?.option
    tracer.add('target-species', 'Target Species' + (species ? ' · ' + species : ''),
      'Only against the selected species. End before changing targets.',
      ['bluff', 'intimidate', 'listen', 'sense-motive', 'spot', 'survival'].map(id => skill(id, 2))
        .concat(effect('damage.roll', 2)),
      { duration: 'manual', disabled: species ? undefined : 'Record your selected species first.' })
    const active = character.conditions?.some(row => row.kind === 'ability' && row.sourceId === 'future.rule.tracer-target-species')
    tracer.add('target-species-change', 'Change Target Species',
      'Free action. Choose a different previously encountered, GM-approved species or creature kind.' +
        (species ? ' Current selection is ' + species + '.' : ''),
      [], { duration: 'instant', cost: 1, changeSpecies: true, currentSpecies: species,
        options: startingSpecies.map(s => s.name).filter(name => name !== species),
        disabled: active ? 'End Target Species before changing your selection.'
          : !species ? 'Record your initial selection first.' : undefined })
  }
  if (tracer.level >= 2) tracer.add('swift-strike', 'Swift Strike', 'Next weapon damage roll against a flat-footed opponent.',
    [effect('damage.roll', 0)], { extraDamageDice: tier(tracer.level, 5, 8) })
  if (tracer.level >= 7) tracer.add('uncanny-stealth', 'Uncanny Stealth',
    'When running or charging, use this instead of the ordinary −20 penalty.',
    [skill('hide', -10), skill('move-silently', -10)], { duration: 'manual' })
  if (tracer.level >= 10) tracer.add('swift-tracking', 'Swift Tracking', 'Track at twice normal speed.',
    [skill('survival', -10)], tracking)

  const road = from('apocalypse.class.road-warrior', 'Road Warrior', apocalypse, 'pp. 61–62')
  if (road.half) road.add('improved-vehicle-modification', 'Improved Vehicle Modification',
    'Modify a vehicle with Craft (mechanical).', [skill('craft-mechanical', road.half, 'competence')])
  if (road.level >= 2) road.add('improved-retain-control', 'Improved Retain Control',
    'Retain control of your vehicle.', [skill('drive', 2, 'competence')])
  if (road.level >= 5) road.add('skillful-boarding', 'Skillful Boarding',
    'Jump between moving vehicles.', [skill('jump', road.level)])

  for (const boost of mutationBoosts(character)) {
    if (!boost.manual) continue
    result.push({
      id: boost.id, name: 'Mutation Damage Boost · ' + boost.name, source: apocalypse + ' · PDF p. 59',
      description: 'Spend before attacking at the table. Add 1d6 only on a hit. The use is spent even on a miss.',
      duration: 'instant', effects: [], limit: day(boost.limit),
    })
  }

  // Declare each feat independently. Their scope differs from the Salvager
  // class features, which also apply when their own conditions are met.
  if (featCount(character, 'Expert Scrounger')) result.push({
    id: 'apocalypse.feat.expert-scrounger', name: 'Expert Scrounger', source: apocalypse + ' · PDF p. 59',
    description: 'Search while scavenging.', duration: 'roll', effects: [skill('search', 5)],
  })
  if (featCount(character, 'Shrewd Bargainer')) {
    const intelligence = getAbilityCheck(character, 'INT').modifier
    result.push({
      id: 'apocalypse.feat.shrewd-bargainer', name: 'Shrewd Bargainer', source: apocalypse + ' · PDF p. 60',
      description: 'Add your Intelligence modifier to Diplomacy while bartering.',
      duration: 'roll', effects: [skill('diplomacy', intelligence ?? 0)],
      disabled: intelligence == null ? 'Record Intelligence first.' : undefined,
    })
  }
  const salvage = from('apocalypse.class.salvager', 'Salvager', apocalypse, 'pp. 62–63')
  if (salvage.level) {
    salvage.add('bargainer', 'Bargainer', 'Change an NPC’s attitude with Diplomacy while bartering with them.',
      [skill('diplomacy', 2, 'competence')])
    salvage.add('jury-rig', 'Jury-Rig', 'Make a temporary repair or jury-rig an item.',
      [skill('repair', 1 + Math.floor((salvage.level - 1) / 3), 'competence')])
  }
  if (salvage.level >= 2) {
    salvage.add('scavenger', 'Scavenger', 'Search while scavenging.', [skill('search', salvage.half)])
    salvage.add('mishap-sense', 'Mishap Sense',
      'Avoid a mishap in a damaged structure. Activate Trap Sense as well if you have it.',
      [effect('save.reflex', tier(salvage.level, 5, 8))])
  }
  if (salvage.level >= 7) salvage.add('treasure-from-trash', 'Treasure from Trash',
    'Spend when rolling Repair on improvised or jury-rigged equipment to make the repair permanent.',
    [], { duration: 'instant', cost: 1 })

  const law = from('apocalypse.class.lawbringer', 'Lawbringer', apocalypse, 'p. 85')
  if (law.level >= 3) law.add('fast-tracker', 'Fast Tracker', 'Track at twice normal speed.',
    [skill('survival', -10)], tracking)
  if (law.level >= 5) law.add('dodge-bullet', 'Dodge Bullet',
    'After a non-area hit, turn a hit into a miss or a critical hit into a regular hit.',
    [], { duration: 'instant', cost: 1 })

  const expedition = from('past.class.explorer', 'Expedition Explorer', 'D20 Modern - Past.pdf', 'pp. 35–36')
  if (expedition.level) expedition.add('sweep', 'Sweep',
    'At encounter start, check terrain and objects within 30 feet in front or to either side.',
    [skill('spot', 4, 'circumstance')]) // PAST-01

  return result
}
