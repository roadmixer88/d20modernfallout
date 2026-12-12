import React, { useLayoutEffect, useRef } from 'react'
import { Breakdown } from '../components/totals.jsx'
import { Disclosure } from '../components/disclosure.jsx'
import { RollButton } from '../components/rolls.jsx'
import { SkillModifiers } from './skill-modifiers.jsx'
import { characterSkills, skillAbilityChecks } from '../../../../packages/compendium/skills.js'
import { signedModifier, skillCheck } from '../../../../packages/rules/skill-check.js'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { conditionEffects, d20ConditionRows } from '../../../../packages/rules/conditions.js'

const poweredMovementSkills = new Set(['Drive', 'Pilot', 'Ride', 'Swim'])

function armorSkillRules(skill, armor) {
  const ride = skill.id === 'core.skill.ride'
  const poweredNonproficiency = armor?.powered && !armor.proficient
  const applies = poweredNonproficiency
    ? skill.armorPenalty || poweredMovementSkills.has(skill.name)
    : skill.armorPenalty && !ride && !(armor?.powered && skill.id === 'core.skill.balance')
  const modifiers = []
  if (applies && armor?.armorPenalty) modifiers.push([`Armor penalty (${armor.name})`, armor.armorPenalty])
  if (skill.id === 'core.skill.move-silently' && armor?.moveSilentlyPenalty) {
    modifiers.push([`Movement noise (${armor.name})`, armor.moveSilentlyPenalty])
  }
  const fastMountPenalty = ride && !armor?.powered ? armor?.armorPenalty : null
  let note = 'Does not apply'
  if (skill.armorPenalty) note = armor === undefined ? skill.armorNote ?? 'May apply' : 'No active penalty'
  if (fastMountPenalty) note = skill.armorNote
  if (modifiers.length) note = 'Applies'
  return { modifiers, fastMountPenalty, note }
}

export function Skills({ character, query = '', filter = 'all', onSearch, onFilter, onSaveSkillModifiers, onRoll, skillsLocation, activeArmor }) {
  const heading = useRef(null)
  const searchInput = useRef(null)
  useLayoutEffect(() => {
    if (skillsLocation?.target === 'section-heading') heading.current.focus()
    if (skillsLocation?.target === 'skill-search') searchInput.current.focus()
  }, [skillsLocation])
  const { class: classCap, crossClass } = character.rankCaps
  const search = query.trim().toLowerCase()
  const matches = characterSkills(character).map(skill => ({ skill, armorRules: armorSkillRules(skill, activeArmor) }))
    .filter(({ skill, armorRules }) => skill.name.toLowerCase().includes(search) && (
    filter === 'all' || (filter === 'trained' && skill.trainedOnly && !skill.untrainedUse)
      || (filter === 'armor' && (skill.armorPenalty || armorRules.modifiers.length))
    ))
  const abilityChecks = filter === 'all'
    ? skillAbilityChecks(character).filter(check => check.name.toLowerCase().includes(search))
    : []

  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1} ref={heading}>Skills</h2>
      <div className="filters">
        <div>
          <label htmlFor="skill-search">Search skills</label>
          <input id="skill-search" type="search" ref={searchInput} value={query} onChange={event => onSearch(event.target.value)} />
        </div>
        <div>
          <label htmlFor="skill-filter">Filter</label>
          <select id="skill-filter" value={filter} onChange={event => onFilter(event.target.value)}>
            <option value="all">All skills</option>
            <option value="trained">Trained only</option>
            <option value="armor">Armor penalty</option>
          </select>
        </div>
      </div>
      {(query || filter !== 'all') && <button type="button" onClick={() => {
        onSearch('')
        onFilter('all')
      }}>Clear search and filter</button>}
      <p>Advancement rank caps · Class {classCap} / Cross-class {crossClass}</p>
      <div>
        {matches.length ? matches.map(({ skill, armorRules }) => {
          const entries = character.skillModifiers?.[skill.id] ?? []
          const ability = getAbilityCheck(character, skill.ability, activeArmor)
          const adjustments = [...ability.rows.slice(1), ...armorRules.modifiers]
          const id = skill.id.split('.').at(-1)
          const targets = ['skill.check', `skill.${id}.check`, 'roll.all', 'roll.d20']
          const effects = conditionEffects(character, targets, scope => scope.skill === id && Object.keys(scope).length === 1)
          const bonuses = effects.map(({ source, value, bonusType }) => ({ source, amount: value, type: bonusType }))
          const check = skillCheck(skill, entries, adjustments, bonuses)
          const fastMount = armorRules.fastMountPenalty ? skillCheck(skill, entries, [
            ...adjustments, [`Armor penalty (${activeArmor.name})`, armorRules.fastMountPenalty],
          ], bonuses) : null
          const livingSpotEffects = id === 'spot' ? conditionEffects(character, ['skill.check'], scope => (
            scope.skill === 'spot' && scope.target === 'living creature' && scope.maxDistanceFeet === 30
          )).filter(effect => effect.scope?.target === 'living creature') : []
          const livingSpot = livingSpotEffects.length ? skillCheck(skill, entries, [
            ...adjustments, ...livingSpotEffects.map(({ source, value }) => [source, value]),
          ], bonuses) : null
          const training = skill.untrainedUse ?? (skill.trainedOnly ? 'Trained only' : 'Untrained use allowed')
          const eligibility = skill.untrainedUse || (skill.trainedOnly ? 'Trained only' : '')
          const summary = [`${skill.ranks} ranks`, check.total, eligibility].filter(Boolean).join(' · ')
          const rollLabel = skill.ranks <= 0 && skill.untrainedTask === 'jury-rig' ? `${skill.name} (jury-rig)` : skill.name
          const actions = skill.ranks <= 0 && skill.untrainedMustTake10 ? undefined : (
            <RollButton onRoll={onRoll} label={rollLabel} modifier={check.total} rows={check.rollRows} />
          )
          return (
            <Disclosure key={skill.id} label={skill.name} summary={summary} actions={actions}>
              <Breakdown source={skill.source} rows={[
                ['Check modifier', check.total],
                ['Ranks', skill.ranks],
                ['Rank contribution', signedModifier(check.ranks)],
                ['Key ability', skill.ability],
                ['Ability modifier', skill.abilityMod],
                ...adjustments.map(([label, amount], index) => [label, signedModifier(amount), `adjustment-${index}`]),
                ['Class-skill context', skill.classContext],
                ['Training', training],
                ['Armor penalty', armorRules.note],
                ...(fastMount ? [['Fast mount or dismount modifier', fastMount.total]] : []),
                ...(skill.useNote ? [['Check requirements', skill.useNote]] : []),
                ...check.rows,
                ...entries.map(({ source, amount }, index) => [source, signedModifier(amount), `manual-${index}`]),
              ]} />
              {fastMount && <RollButton onRoll={onRoll} label="Ride (fast mount or dismount)"
                modifier={fastMount.total} rows={fastMount.rollRows}>Roll fast mount or dismount</RollButton>}
              {livingSpot && <div>
                <p>For a living target within 30 ft without total cover.</p>
                <RollButton onRoll={onRoll} label="Spot (living creature within 30 ft)"
                  modifier={livingSpot.total} rows={livingSpot.rollRows}>Roll Spot with chem bonus</RollButton>
              </div>}
              {onSaveSkillModifiers && <SkillModifiers skill={skill} entries={entries}
                onSave={updated => onSaveSkillModifiers(skill.id, updated)} />}
            </Disclosure>
          )
        }) : abilityChecks.length === 0 && <p>No skills match.</p>}
      </div>
      {abilityChecks.length > 0 && (
        <section aria-labelledby="untrained-checks">
          <h3 id="untrained-checks">Untrained ability checks</h3>
          {abilityChecks.map(({ id, name, ability, use, source }) => {
            const { modifier, rows } = getAbilityCheck(character, ability, activeArmor)
            const effects = d20ConditionRows(character)
            const total = modifier === null ? null : modifier + effects.reduce((sum, [, amount]) => sum + amount, 0)
            return (
              <Disclosure key={id} label={name} summary={`${ability} check · ${signedModifier(total)}`}
                actions={<RollButton onRoll={onRoll} label={`${name} (${ability} check)`} modifier={total} rows={[...rows, ...effects]} />}>
                <p>{use}</p>
                {source && <p className="source">{source}</p>}
              </Disclosure>
            )
          })}
        </section>
      )}
      <span className="sr-only" role="status">
        {matches.length} skill{matches.length === 1 ? '' : 's'} found.
        {abilityChecks.length > 0 && ` ${abilityChecks.length} untrained ability checks found.`}
      </span>
    </section>
  )
}
