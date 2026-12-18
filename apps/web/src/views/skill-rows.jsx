import React from 'react'
import { Breakdown } from '../components/totals.jsx'
import { Disclosure } from '../components/disclosure.jsx'
import { RollButton } from '../components/rolls.jsx'
import { characterSkills } from '../../../../packages/compendium/skills.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { armorSkillRules, skillTotals } from '../skill-totals.js'
import { abilityRollRows, conditionRows } from '../../../../packages/rules/conditions.js'
import { checkModifier } from '../../../../packages/rules/dice.js'
import './skills.css'

export function SkillRow({ skill, totals, armorRules, favorite, onToggleFavorite, onRoll, children, compact, removalFocus }) {
  const targets = ['skill.check', 'skill.' + skill.id.split('.').at(-1) + '.check']
  const { adjustments, check, fastMount, livingSpot } = totals
  const untrained = skill.ranks < 1
  const restriction = untrained && skill.untrainedUse
  const rollLabel = untrained && skill.untrainedTask === 'jury-rig' ? `${skill.name} (jury-rig)` : skill.name
  return (
    <div className="skill-row">
      {onToggleFavorite && (
        <button type="button" className="favorite-skill" aria-label={`Favorite ${skill.name}`} aria-pressed={favorite}
          title={favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={event => {
            if (favorite && event.currentTarget === document.activeElement) removalFocus?.current?.focus()
            onToggleFavorite(skill.name)
          }}>
          {favorite ? '★' : '☆'}
        </button>
      )}
      <details>
        <summary>
          <span className="skill-name">{skill.name}</span>
          {!compact && <small className="skill-ability">{skill.ability}</small>}
          <strong>
            {!compact && <small>{skill.ranks} ranks<span className="skill-separator"> · </span></small>}
            <b>{check.total}</b>
          </strong>
          {(restriction || skill.useNote) && <small className="skill-note">{restriction || skill.useNote}</small>}
        </summary>
        <div className="disclosure-body">
          <Breakdown source={skill.source} rows={[
            ['Check modifier', check.total],
            ['Ranks', skill.ranks],
            ['Rank contribution', signedModifier(check.ranks)],
            ['Key ability', skill.ability],
            ['Ability modifier', skill.abilityMod],
            ...adjustments.map(([label, amount], index) => [label, signedModifier(amount), `adjustment-${index}`]),
            ['Class-skill context', skill.classContext],
            ...(totals.mastery && checkModifier(check.total) != null
              ? [['Take 10 under stress', 10 + checkModifier(check.total)]] : []),
            ['Training', restriction || (skill.trainedOnly ? 'Trained only' : 'Untrained use allowed')],
            ['Armor penalty', armorRules.note],
            ...(fastMount ? [['Fast mount or dismount modifier', fastMount.total]] : []),
            ...(skill.useNote ? [['Check requirements', skill.useNote]] : []),
            ...check.rows,
            ...totals.manual.map(({ source, amount }, index) => [source, signedModifier(amount), `manual-${index}`]),
          ]} />
          {fastMount && <RollButton onRoll={onRoll} targets={targets} label="Ride (fast mount or dismount)"
            modifier={fastMount.total} rows={fastMount.rollRows}>Roll fast mount or dismount</RollButton>}
          {livingSpot && <div>
            <p>For a living target within 30 ft without total cover.</p>
            <RollButton onRoll={onRoll} targets={targets} label="Spot (living creature within 30 ft)"
              modifier={livingSpot.total} rows={livingSpot.rollRows}>Roll Spot with chem bonus</RollButton>
          </div>}
          {totals.precision && <div>
            <p>Use INT by default. For manual precision the GM may choose DEX. Sheet rolls appear in history. Give the modifier to the GM for a secret roll.</p>
            <RollButton onRoll={onRoll} targets={targets} label="Disable Device (DEX)"
              modifier={totals.precision.total} rows={totals.precision.rollRows}>GM · DEX {totals.precision.total}</RollButton>
          </div>}
          {children}
        </div>
      </details>
      {!(untrained && skill.untrainedMustTake10) &&
        <RollButton onRoll={onRoll} targets={targets} label={rollLabel} modifier={check.total} rows={check.rollRows} />}
    </div>
  )
}

export function skillRows(character, activeArmor, search, filter, favorites) {
  return characterSkills(character)
    .filter(skill => skill.name.toLowerCase().includes(search))
    .map(skill => ({ skill, armorRules: armorSkillRules(skill, activeArmor, character), favorite: favorites.includes(skill.name) }))
    .filter(({ skill, armorRules, favorite }) => filter === 'all'
      || (filter === 'favorites' && favorite)
      || (filter === 'trained' && skill.trainedOnly && !skill.untrainedUse)
      || (filter === 'armor' && (skill.armorPenalty || armorRules.modifiers.length)))
    .map(row => ({ ...row, totals: skillTotals(character, row.skill, activeArmor, row.armorRules) }))
}

export function quickRows(character, activeArmor, search, favorites) {
  if (search) return { matches: skillRows(character, activeArmor, search, 'all', favorites) }
  const skills = characterSkills(character)
  const available = skills.filter(skill => favorites.includes(skill.name))
  const candidates = available.length
    ? available.sort((a, b) => favorites.indexOf(a.name) - favorites.indexOf(b.name))
    : skills.sort((a, b) => b.ranks - a.ranks || a.name.localeCompare(b.name))

  // Favorites can include restricted skills. Ranked suggestions must be rollable.
  const matches = []
  for (const skill of candidates) {
    if (!available.length && skill.ranks < 1 && skill.untrainedMustTake10) continue
    const armorRules = armorSkillRules(skill, activeArmor, character)
    const totals = skillTotals(character, skill, activeArmor, armorRules)
    if (!available.length && checkModifier(totals.check.total) === null) continue
    matches.push({ skill, armorRules, totals, favorite: Boolean(available.length) })
    if (matches.length === 4) break
  }
  return { matches, favoriteCount: available.length }
}

export function AbilityChecks({ abilityChecks, character, activeArmor, onRoll }) {
  if (!abilityChecks.length) return null
  return (
    <section aria-labelledby="untrained-checks">
      <h3 id="untrained-checks">Untrained ability checks</h3>
      {abilityChecks.map(({ id, name, ability, use, source }) => {
        const { modifier, rows } = getAbilityCheck(character, ability, activeArmor)
        const effects = [...abilityRollRows(character, ability), ...conditionRows(character, ['untrained.' + id])]
        const total = modifier === null ? null : modifier + effects.reduce((sum, [, amount]) => sum + amount, 0)
        return (
          <Disclosure key={id} label={name} summary={`${ability} check · ${signedModifier(total)}`}
            actions={<RollButton onRoll={onRoll} targets={['ability.check', 'ability.' + ability + '.check', 'untrained.' + id]} label={`${name} (${ability} check)`} modifier={total} rows={[...rows, ...effects]} />}>
            <p>{use}</p>
            {source && <p className="source">{source}</p>}
          </Disclosure>
        )
      })}
    </section>
  )
}
