import { genderBenefits } from './gender.js'
import { progressionCatalog } from '../compendium/advancement.js'
import { levelSkillOptions } from '../compendium/skills.js'
import { getAbilityCheck } from './ability-check.js'
import { progressionState } from './advancement.js'
import { maximumHp } from './character-totals.js'
import { checkModifier } from './dice.js'
import { temporaryHitPoints } from './damage.js'

const effect = (target, value, bonusType) => ({ target, value, ...(bonusType && { bonusType }) })
const skill = (slug, value, type) => effect('skill.' + slug + '.check', value, type)
const source = page => 'D20 Modern - Core Rulebook.pdf · PDF ' + (typeof page === 'number' ? 'p. ' : 'pp. ') + page
const once = { duration: 'roll' }
const daily = uses => ({ limit: { period: 'day', uses } })

function baseWill(character) {
  const details = character.saves?.find(([label]) => label === 'Will')?.[2]
  const base = checkModifier(details?.find(([label]) => label === 'Base save')?.[1])
  return character.classBonuses?.will ?? base ??
    progressionState(character, progressionCatalog(character)).current?.will
}

// The saved class level is authoritative for fixed advanced features. Check
// individual talent selections separately, including older name-only records.
export function coreActivations(character) {
  const result = []
  const slug = name => name.toLowerCase().replaceAll(' ', '-')
  const levels = name => character.classes?.find(c =>
    c.id === 'core.class.' + slug(name) || c.name === name || c.name === name + ' Hero')?.levels ?? 0
  const talents = name => character.talents?.filter(t => t.name === name || t.id === 'core.talent.' + slug(name)) ?? []
  const talent = name => talents(name)[0]
  const mod = key => getAbilityCheck(character, key).modifier
  const add = (id, name, page, description, effects, rules) => {
    result.push({ id: 'core.' + id, name, source: source(page), description, effects, ...rules })
  }
  const checks = (filter, amount) => levelSkillOptions(character).filter(filter).map(s => skill(s.id.split('.').at(-1), amount))
  const effort = ['Advanced Extreme Effort', 'Improved Extreme Effort', 'Extreme Effort'].find(talent)
  if (effort) {
    const value = effort.startsWith('Advanced') ? 6 : effort.startsWith('Improved') ? 4 : 2
    add('extreme-effort', effort, 22, 'Spend a full-round action before a Strength check or Strength-based skill check.',
      [effect('ability.STR.check', value), ...checks(s => s.ability === 'STR', value)], once)
  }
  if (talent('Defensive Roll')) {
    add('defensive-roll', 'Defensive Roll', 24,
      'Use only if able to react to a melee or ranged hit that would drop you to 0 HP or less. Enter damage after reduction. The Reflex save halves it on success. Applies damage here, including temporary HP. Evasion does not apply.',
      [], { duration: 'instant', cost: 1, check: { save: 'Reflex' }, medical: 'defensive-roll',
        input: { label: 'Damage after reduction, before temporary HP', min: Math.max(1, character.hp + temporaryHitPoints(character)), max: Number.MAX_SAFE_INTEGER } })
  }
  const feat = name => character.feats?.some(row => row.name === name)
  if (feat('Dead Aim')) add('dead-aim', 'Dead Aim', '82–83',
    'After aiming for a full round. End if you move, are attacked or lose concentration before the attack.',
    [effect('attack.ranged.roll', 2, 'circumstance')], once)
  if (feat('Combat Throw')) add('combat-throw', 'Combat Throw', 82,
    'On an opposed Strength or Dexterity check to attempt or resist a trip or grapple.',
    [effect('ability.STR.check', 2), effect('ability.DEX.check', 2)], once)
  const opportunity = Math.max(1, 1 + (feat('Combat Reflexes') ? mod('DEX') ?? 0 : 0))
  const fastShot = character.specialAbilities?.some(row => row.name === 'Fast Shot')
  if (fastShot || feat('Combat Reflexes') || talent('Opportunist') || feat('Agile Riposte') || feat('Improved Combat Throw')) {
    add('opportunity', 'Attack of opportunity', 82, 'Count a regular melee opportunity before rolling. Only one per opponent per round.' +
      (fastShot ? ' Use Fast Shot on the firearm itself for the extra opportunity (Fallout p. 15).' : ''),
      [], { duration: 'instant', opportunity })
  }
  if (feat('Agile Riposte')) add('agile-riposte', 'Agile Riposte', 78,
    'When your Dodge target misses you in melee, count an opportunity and roll a melee attack against that target.',
    [], { duration: 'instant', opportunity, limit: { period: 'round', uses: 1 } })
  if (feat('Improved Combat Throw')) add('improved-combat-throw', 'Improved Combat Throw', 85,
    'After a melee miss against you, count an opportunity and attempt a trip. Use Combat Throw for the opposed check.',
    [], { duration: 'instant', opportunity })
  if (talent('Opportunist')) {
    add('opportunist', 'Opportunist', 24,
      'Take an attack of opportunity against an opponent just damaged in melee by another character. Counts toward your normal limit. Once per round.',
      [], { duration: 'round', rounds: 1, cost: 1, opportunity, limit: { period: 'round', uses: 1 } })
  }
  if (talent('Second Wind')) {
    const heal = Math.max(0, mod('CON') ?? 0)
    const max = maximumHp(character)
    add('second-wind', 'Second Wind', 26, 'Recover up to your Constitution modifier in HP, capped at maximum HP (CORE-04).',
      [], { duration: 'instant', cost: 1, heal,
        disabled: !heal ? 'Requires a positive Constitution modifier.'
          : max == null || !Number.isSafeInteger(character.hp) ? 'Record current and maximum HP first.'
            : character.hp >= max ? 'Already at maximum HP.' : undefined })
  }
  if (talent('Stamina')) {
    const rest = { duration: 'instant', group: 'core.stamina', medical: 'stamina', ...daily(1) }
    const description = 'After an evening of rest, recover up to ' + 2 * character.level + ' HP.'
    add('stamina', 'Stamina', 26, description + ' Leave temporary scores unchanged.', [], rest)
    for (const { key, score, name } of character.abilities ?? []) {
      const current = character.temporary?.[key]
      if (!Number.isSafeInteger(current) || current >= score) continue
      add('stamina-' + key.toLowerCase(), 'Stamina · ' + name, 26,
        description + ' If the temporary score is damage, restore ' + name + ' from ' + current +
        ' to ' + Math.min(score, current + 2) + '.', [], { ...rest, restore: key })
    }
  }
  const smart = levels('Smart')
  if (smart && talent('Linguist')) {
    add('linguist', 'Linguist', 27, 'Use Intelligence for speech or Decipher Script for writing. DC 15 related, 20 unrelated, 25 ancient or unique (CORE-05).',
      [effect('ability.INT.check', smart), skill('decipher-script', smart)], once)
  }
  if (smart && talent('Exploit Weakness')) {
    add('exploit-weakness', 'Exploit Weakness', 28,
      'After one round, take a move action to study one opponent. On success use Intelligence for attack rolls against that opponent. End before attacking anyone else.',
      [], { duration: 'combat', check: { ability: 'INT', dc: 15, bonus: smart } })
  }
  if (smart && talent('Plan')) {
    add('plan', 'Plan', 28, 'Prepare before the encounter. The circumstance bonus applies for three rounds, then falls by 1 each round.',
      [effect('attack.roll', 1, 'circumstance'), effect('skill.check', 1, 'circumstance')],
      { duration: 'round', rounds: 5, plan: true, recipient: 'either', includeSelf: true, maxTargets: 99, check: { ability: 'INT', dc: 10, bonus: smart } })
  }
  if (smart && talent('Trick')) {
    const dc = 10 + smart + Math.max(0, mod('INT'))
    add('trick', 'Trick', 28, 'Full-round action against an eligible NPC within 30 ft. On success, the target rolls Reflex DC ' + dc +
      ' or is dazed for one round. One attempt per target per encounter.', [],
    { duration: 'instant', check: { ability: 'INT', dc: 15, bonus: smart } })
  }
  const dedicated = levels('Dedicated')
  if (dedicated && talent('Empathy')) {
    add('empathy', 'Empathy', 29, 'Observe the subject for at least one minute before the check.',
      checks(s => ['Bluff', 'Diplomacy', 'Handle Animal', 'Intimidate', 'Sense Motive'].includes(s.name) ||
        s.name.startsWith('Perform ('), dedicated), once)
  }
  const aid = talents('Improved Aid Another').length
  if (aid) {
    const rules = { duration: 'round', rounds: 1, recipient: 'ally', group: 'core.improved-aid-another' }
    const text = 'After a successful Aid Another attack against Defense 10, apply against that opponent on the ally’s next turn (p. 149).'
    add('aid-attack', 'Improved Aid Another · Attack', 29, text, [effect('attack.roll', 2 + aid, 'circumstance')], rules)
    add('aid-defense', 'Improved Aid Another · Defense', 29, text, [effect('defense.total', 2 + aid, 'circumstance')], rules)
  }
  if (dedicated && talent('Intuition')) {
    add('intuition', 'Intuition', 29, 'On a successful Will save, ask the GM for a hunch about the situation.', [],
      { duration: 'instant', check: { save: 'Will', dc: 15 }, ...daily(dedicated) })
  }
  if (talent('Aware')) {
    const will = baseWill(character)
    add('aware', 'Aware', 30, 'Add your base Will save to a Listen or Spot check to avoid surprise.',
      [skill('listen', will ?? 0), skill('spot', will ?? 0)],
      { ...once, disabled: will == null ? 'Base Will save unavailable.' : !will ? 'Base Will save is zero.' : undefined })
  }
  const charismatic = levels('Charismatic')
  if (charismatic && talent('Charm')) {
    const benefits = genderBenefits(talents('Charm').map(t => t.option), charismatic)
    for (const { specific, labels, bonus } of benefits) {
      const id = specific ? 'charm' : 'charm-all'
      const name = benefits.length === 1 ? 'Charm' : specific ? 'Charm (specific)' : 'Charm (all genders)'
      const limit = !specific && benefits.length > 1 ? ' Use the higher specific bonus when it matches.' : ''
      add(id, name, 31, labels.join(' / ') + ' · +' + bonus +
        ' on a Charisma-based skill check to influence a matching NPC who is indifferent or friendlier.' + limit,
        checks(s => s.ability === 'CHA', bonus), { ...once, group: 'core.charm' })
    }
  }
  if (charismatic && talent('Favor')) {
    add('favor', 'Favor', 31, 'Ask the GM for the DC (10–30). No retries for the same request.', [],
      { duration: 'instant', cost: 1, check: { bonus: charismatic } })
  }
  if (charismatic && talent('Fast-Talk')) {
    add('fast-talk', 'Fast-Talk', 32, 'Use when lying, cheating or otherwise deceiving someone.',
      ['bluff', 'diplomacy', 'gamble'].map(id => skill(id, charismatic)), once)
  }
  const social = {
    Captivate: 'Target focuses on you for one round. Maintain concentration for a new save each round.',
    Dazzle: 'Target takes −' + talents('Dazzle').length +
      ' on attacks, ability and skill checks, and saves for ' + charismatic + ' rounds.',
    Taunt: 'Target is dazed for one round.',
  }
  for (const [name, outcome] of Object.entries(social)) {
    if (!charismatic || !talent(name)) continue
    const dc = 10 + charismatic + Math.max(0, mod('CHA'))
    add(name.toLowerCase(), name, 32, 'Attack action against an eligible NPC within 30 ft. On success, the target rolls Will DC ' +
      dc + '. On failure, ' + outcome[0].toLowerCase() + outcome.slice(1), [],
    { duration: 'instant', check: { ability: 'CHA', dc: 15, bonus: charismatic } })
  }
  const rounds = mod('CHA')
  const leadership = { recipient: 'ally', duration: 'round', rounds: Math.max(1, rounds),
    disabled: rounds > 0 ? undefined : 'Requires a positive Charisma modifier for the duration.',
    maxTargets: Math.max(1, Math.floor(charismatic / 2)), check: { ability: 'CHA', dc: 10 } }
  if (charismatic && talent('Coordinate')) {
    add('coordinate', 'Coordinate', 32, 'Spend a full round directing allies within 30 ft.',
      [effect('attack.roll', 1), effect('skill.check', 1)], leadership)
  }
  if (charismatic && (talent('Inspiration') || talent('Greater Inspiration'))) {
    const improved = talent('Greater Inspiration')
    add('inspiration', improved ? 'Greater Inspiration' : 'Inspiration', 32,
      'Allies must see and hear you for a full round.' + (improved ? ' Includes the Inspiration bonus.' : ''),
      ['save.all', 'attack.roll', 'damage.roll'].map(target => effect(target, improved ? 3 : 2, 'morale')), leadership)
  }
  advancedActivations({ character, levels, mod, add, talent })
  return result
}

function advancedActivations({ character, levels, mod, add, talent }) {
  const soldier = levels('Soldier')
  if (soldier >= 4) {
    const aid = { recipient: 'either', maxTargets: 99, group: 'core.tactical-aid',
      duration: 'round', rounds: Math.floor(soldier / 2) }
    const value = Math.max(1, mod('INT'))
    const text = 'Aid one ally as an attack action or everyone including yourself as a full-round action. Stay within sight and voice range.'
    add('tactical-aid-attack', 'Tactical Aid · Attack', 167, text, [effect('attack.roll', value, 'competence')], aid)
    add('tactical-aid-defense', 'Tactical Aid · Defense', 167, text, [effect('defense.total', value, 'dodge')], aid)
  }
  const artist = levels('Martial Artist')
  if (artist >= 2) add('flying-kick', 'Flying Kick', 168, 'Apply to the unarmed strike at the end of a charge.',
    [effect('damage.named.unarmed.roll', artist)], once)
  if (artist >= 5) {
    const actionDice = character.level >= 15 ? 3 : character.level >= 8 ? 2 : 1
    const improved = artist >= 10
    add('iron-fist', improved ? 'Improved Iron Fist' : 'Iron Fist', 169,
      'Activate after an unarmed hit, before rolling damage.' + (improved ? ' Applies to every hit this round (CORE-25).' : ''),
      [effect(improved ? 'damage.roll' : 'damage.named.unarmed.roll', 1)],
      { cost: 1, actionDice, ...(improved ? { duration: 'round', rounds: 1 } : once) })
  }
  if (artist >= 7) add('flurry-of-blows', 'Flurry of Blows', 169,
    'Unarmored full-round action. Roll one extra unarmed attack at your highest base attack bonus. All attacks take the penalty.',
    [effect('attack.roll', -2)], { duration: 'round', rounds: 1 })
  const gunslinger = levels('Gunslinger')
  if (gunslinger >= 4) add('defensive-position', 'Defensive Position', 170,
    'Use with quarter through nine-tenths cover. End when you leave cover.',
    [effect('defense.total', 2, 'cover'), effect('save.reflex', 2, 'cover')], { duration: 'manual' })
  if (gunslinger >= 5) add('lightning-shot', 'Lightning Shot', 170,
    'Full-round action. Roll one extra qualifying attack at your highest base attack bonus. Move at most a 5-foot step.',
    [effect('attack.roll', -2)], { duration: 'round', rounds: 1 })
  if (gunslinger >= 10) add('bullseye', 'Bullseye', 170,
    'After a hit matching Weapon Focus and Greater Weapon Focus, add 3d6 before rolling damage.',
    [effect('damage.focused.roll', 0)], { ...once, extraDamageDice: 3, cost: 1 })
  const infiltrator = levels('Infiltrator')
  if (infiltrator) add('sweep', infiltrator >= 8 ? 'Improved Sweep' : 'Sweep', 172,
    'At encounter start, check within 30 ft, excluding the area behind you.' +
    (infiltrator >= 8 ? ' On success, compare the danger to your level.' : ''),
    [skill('spot', 4, 'circumstance')], once)
  const daredevil = levels('Daredevil')
  if (daredevil) add('fearless', 'Fearless', 173, 'Apply to a Will save against fear. Resist intimidation already includes this bonus.',
    [effect('save.will.fear', 4, 'morale')], once)
  if (daredevil >= 5) {
    const stats = ['Strength', 'Dexterity', 'Constitution']
    const modes = daredevil >= 8 ? stats.map(exclude => stats.filter(s => s !== exclude)) : stats.map(s => [s])
    for (const mode of modes) {
      const labels = mode.map(s => s.slice(0, 3).toUpperCase())
      add('adrenaline-rush-' + labels.join('-').toLowerCase(), 'Adrenaline Rush · ' + labels.join(' + '), 174,
        'Increase the selected scores by 1d4 + 1. Fatigue follows when the rush ends.',
        mode.map(s => effect('ability.' + s.toLowerCase() + '.score', 1)),
        { duration: 'round', rounds: daredevil, cost: 1, group: 'core.adrenaline-rush',
          effectDice: '1d4+1', fatigue: daredevil >= 8 ? '1d6+2' : '1d4+1' })
    }
  }
  const guard = levels('Bodyguard')
  if (guard >= 2) add('combat-sense', 'Combat Sense', 175,
    'Designate one opponent on your action. End before attacking a different opponent.',
    [effect('attack.roll', guard >= 8 ? 2 : 1, 'competence')], { duration: 'manual' })
  if (guard >= 7) add('defensive-strike', 'Defensive Strike', 175,
    'On your next turn, attack the opponent whose melee attack missed you during total defense.',
    [effect('attack.roll', 4)], once)
  if (guard >= 10) add('blanket-protection', 'Blanket Protection', '175–176',
    'Spend a full-round action to protect up to six allies.',
    [effect('defense.total', 1, 'insight')], { duration: 'round', rounds: 3, cost: 1, recipient: 'ally', maxTargets: 6 })
  const scientist = levels('Field Scientist')
  if (scientist >= 5) {
    const specialty = character.specialAbilities?.find(f => f.name === 'Minor Breakthrough')?.option
    add('minor-breakthrough', 'Minor Breakthrough', 177,
      'End after a Reputation check against someone with a rank in ' + (specialty ?? 'your chosen specialty') + '.',
      [effect('stat.reputation', 2)], { duration: 'manual' })
  }
  if (scientist >= 7) add('smart-survival', 'Smart Survival', 177, 'Reduce the incoming damage by 5.',
    [effect('stat.damage-reduction', 5)], { duration: 'damage', cost: 1 })
  if (scientist >= 10) add('major-breakthrough', 'Major Breakthrough', 178,
    'End after a Reputation check against someone trained in behavioral, earth and life or physical sciences, or technology. Stacks with Minor Breakthrough.',
    [effect('stat.reputation', 2)], { duration: 'manual' })
  const techie = levels('Techie')
  if (techie) add('jury-rig', 'Jury-Rig', 179, 'Apply to a temporary or jury-rigged Repair check.',
    [skill('repair', techie >= 7 ? 4 : 2, 'competence')], once)
  const medic = levels('Field Medic')
  const expert = medic >= 2
  const touch = talent('Healing Touch 2') ? 4 : talent('Healing Touch 1') ? 2 : 0
  // Fallout PDF p. 18. Healer replaces the dice, retaining flat bonuses.
  const healer = character.feats?.some(f => f.name === 'Healer')
  if (expert || touch || healer) {
    const bonus = (expert ? medic : 0) + touch
    const treatment = { recipient: 'ally', duration: 'instant', check: { skill: 'treat-injury', dc: 15 },
      patientLimit: 'medical', healDice: (healer ? '1d8' : '1d4') + (bonus ? '+' + bonus : '') }
    add('restore-hp', [expert && 'Expert Healer', touch && 'Healing Touch', healer && 'Healer'].filter(Boolean).join(' + '),
      expert ? 182 : touch ? 30 : '75–76', (healer ? 'Healer (Fallout PDF p. 18). ' : '') + 'Use a medical kit as a full-round action, once successfully per patient per day (pp. 75–76).',
      [], treatment)
    if (medic >= 4) add('restore-hp-mastery', 'Medical kit · Medical Mastery', 182,
      'Take 10 even while distracted. Use a medical kit as a full-round action, once successfully per patient per day.',
      [], { ...treatment, take10: true })
  }
  const surgery = character.feats?.some(f => f.name === 'Surgery' || f.id === 'core.feat.surgery')
  const kit = character.inventory?.some(item => item.carryStatus !== 'stored' &&
    item.name?.toLowerCase() === 'surgery kit' && (item.quantity ?? 1) > 0)
  {
    const bonus = (expert ? medic : 0) + touch
    const operation = { medical: 'surgery', carriedKit: Boolean(kit), recipient: 'ally', duration: 'instant', healingBonus: bonus, healingDie: healer ? 12 : 6 }
    const check = { skill: 'treat-injury', dc: 20, bonus: surgery ? 0 : -4, bonusLabel: 'Missing Surgery feat' }
    const text = (healer ? 'Healer (Fallout PDF p. 18). ' : '') + 'Restore 1d' + operation.healingDie + ' HP per patient level' + (bonus ? ' + ' + bonus : '') +
      ' once per 24 hours. Roll for time and track fatigue on success.' + (surgery ? '' : ' Includes −4 without the Surgery feat.')
    add('surgery', 'Surgery', '75–76', text, [], { ...operation, check })
    if (medic >= 4) add('surgery-mastery', 'Surgery · Medical Mastery', 182,
      'Take 10 even while distracted. ' + text, [], { ...operation, check, take10: true })
  }
  if (medic >= 7) add('minor-medical-miracle', 'Minor Medical Miracle', 182,
    'Use within three rounds of death. On success the patient rolls Fortitude DC 15 to stabilize at 0 HP. Either failure prevents another attempt.',
    [], { medical: 'miracle', recipient: 'ally', duration: 'instant', check: { skill: 'treat-injury', dc: 30 }, saveDC: 15 })
  if (medic >= 10) add('medical-miracle', 'Medical Miracle', 182,
    'Use within three minutes of death. On success the patient rolls Fortitude DC 20 to return with 1d6 HP. Either failure prevents another attempt.',
    [], { medical: 'miracle', recipient: 'ally', duration: 'instant', check: { skill: 'treat-injury', dc: 40 }, saveDC: 20 })
  if (levels('Investigator')) add('profile', 'Profile', '183–184',
    'After DC 15 Gather Information and DC 15 Investigate succeed, apply to a check for evidence or to locate or capture the suspect.',
    [effect('skill.check', 2, 'circumstance'), effect('ability.check', 2, 'circumstance')], once)
  const personality = levels('Personality')
  if (personality) add('unlimited-access', 'Unlimited Access', 185, 'Use to gain entry to a private or invitation-only event.',
    [skill('bluff', personality), skill('diplomacy', personality)], once)
  const negotiator = levels('Negotiator')
  if (negotiator) add('conceal-motive', 'Conceal Motive', 187, 'Use to oppose Sense Motive.',
    [skill('bluff', negotiator)], once)
}
