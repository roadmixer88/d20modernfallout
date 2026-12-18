import { characterSkills, skillAbilityChecks } from '../../../../packages/compendium/skills.js'
import { combatConditionTargets } from './attack-profiles.jsx'

export const otherStats = {
  'Base Attack Bonus': 'stat.base-attack',
  Reputation: 'stat.reputation',
  Wealth: 'stat.wealth',
}

function choices(group, labels) {
  return Object.entries(labels).map(([target, label]) => ({ group, target, label }))
}

export function conditionTargets(character, equipment) {
  return [
    ...choices('Rolls', {
      'roll.all': 'All rolls', 'roll.d20': 'All d20 rolls', 'roll.custom': 'Custom dice rolls',
      'skill.check': 'All skill checks', 'ability.check': 'All ability checks', 'save.all': 'All saving throws',
      'attack.roll': 'All attack rolls', 'damage.roll': 'All attack damage rolls',
    }),
    ...choices('Play stats', {
      'defense.total': 'Defense', 'initiative.check': 'Initiative', 'movement.speed': 'Speed (ft)',
      'stat.damage-reduction': 'Damage reduction', 'stat.current-hp': 'Current HP',
      'stat.max-hp': 'Max HP and current HP', 'stat.action-points': 'Action Points',
    }),
    ...character.saves.filter(([label, value]) => Object.hasOwn(otherStats, label) && value != null)
      .map(([label]) => ({ group: 'Other totals', target: otherStats[label], label })),
    ...choices('Saving throws', {
      'save.fortitude': 'Fortitude', 'save.reflex': 'Reflex', 'save.will': 'Will',
      'save.radiation': 'Fortitude versus radiation only',
      'save.poison': 'Fortitude versus poison only',
      'save.disease': 'Fortitude versus non-airborne disease only',
      'save.airborne': 'Fortitude versus airborne pathogens only',
      'save.electrical': 'Fortitude when taking electrical damage only',
      'save.fear': 'Saves against fear only',
      'save.will.fear': 'Will against fear only',
    }),
    ...choices('Ability scores', { 'ability.all.score': 'All ability scores' }),
    ...character.abilities.map(({ name }) => ({
      group: 'Ability scores', label: name + ' score', target: 'ability.' + name.toLowerCase() + '.score',
    })),
    ...character.abilities.map(({ key, name }) => ({
      group: 'Ability checks', label: name + ' checks', target: 'ability.' + key + '.check',
    })),
    ...combatConditionTargets(character, equipment),
    ...characterSkills(character).map(({ id, name }) => ({
      group: 'Individual skills', label: name, target: 'skill.' + id.split('.').at(-1) + '.check',
    })),
    ...skillAbilityChecks(character).map(({ id, name }) => ({
      group: 'Untrained ability checks', label: name + ' (untrained)', target: 'untrained.' + id,
    })),
    ...choices('Automatic rolls', {
      'roll.automatic': 'All automatic rolls except saves', 'roll.healing': 'Healing rolls',
      'roll.temporary-hp': 'Temporary HP rolls', 'roll.hp-loss': 'HP loss rolls',
      'roll.addiction': 'Addiction chance rolls', 'roll.duration': 'Duration rolls',
    }),
  ]
}
