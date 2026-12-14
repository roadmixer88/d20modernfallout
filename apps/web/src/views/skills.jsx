import React, { useLayoutEffect, useRef, useState } from 'react'
import { Breakdown } from '../components/totals.jsx'
import { Disclosure } from '../components/disclosure.jsx'
import { RollButton } from '../components/rolls.jsx'
import { SkillModifiers } from './skill-modifiers.jsx'
import { characterSkills, skillAbilityChecks } from '../../../../packages/compendium/skills.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { armorSkillRules, skillTotals } from '../skill-totals.js'
import { abilityRollRows, conditionRows } from '../../../../packages/rules/conditions.js'
import { checkModifier } from '../../../../packages/rules/dice.js'
import './skills.css'

function SkillRow({ skill, totals, armorRules, favorite, onToggleFavorite, onRoll, onSaveSkillModifiers, compact, removalFocus }) {
  const targets = ['skill.check', 'skill.' + skill.id.split('.').at(-1) + '.check']
  const { entries, adjustments, check, fastMount, livingSpot } = totals
  const untrained = skill.ranks <= 0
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
          {onSaveSkillModifiers && <SkillModifiers skill={skill} entries={entries}
            onSave={updated => onSaveSkillModifiers(skill.id, updated)} />}
        </div>
      </details>
      {!(untrained && skill.untrainedMustTake10) &&
        <RollButton onRoll={onRoll} targets={targets} label={rollLabel} modifier={check.total} rows={check.rollRows} />}
    </div>
  )
}

function skillRows(character, activeArmor, search, filter, favorites) {
  return characterSkills(character)
    .filter(skill => skill.name.toLowerCase().includes(search))
    .map(skill => ({ skill, armorRules: armorSkillRules(skill, activeArmor), favorite: favorites.includes(skill.name) }))
    .filter(({ skill, armorRules, favorite }) => filter === 'all'
      || (filter === 'favorites' && favorite)
      || (filter === 'trained' && skill.trainedOnly && !skill.untrainedUse)
      || (filter === 'armor' && (skill.armorPenalty || armorRules.modifiers.length)))
    .map(row => ({ ...row, totals: skillTotals(character, row.skill, activeArmor, row.armorRules) }))
}

function AbilityChecks({ abilityChecks, character, activeArmor, onRoll }) {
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

export function QuickSkills({ character, activeArmor, onRoll, favoriteSkills = [], onToggleFavorite, onSearch }) {
  const [query, setQuery] = useState('')
  const searchInput = useRef(null)
  const search = query.trim().toLowerCase()
  const abilityChecks = search ? skillAbilityChecks(character).filter(check => check.name.toLowerCase().includes(search)) : []
  const rows = skillRows(character, activeArmor, search, 'all', favoriteSkills)
  const favorites = rows.filter(row => row.favorite)
    .sort((a, b) => favoriteSkills.indexOf(a.skill.name) - favoriteSkills.indexOf(b.skill.name))
  const shortcuts = favorites.length ? favorites : rows
    .filter(({ skill, totals }) => !(skill.ranks <= 0 && skill.untrainedMustTake10) && checkModifier(totals.check.total) !== null)
    .sort((a, b) => b.skill.ranks - a.skill.ranks || a.skill.name.localeCompare(b.skill.name))
  const matches = search ? rows : shortcuts.slice(0, 4)
  const count = matches.length + abilityChecks.length
  return (
    <section className="quick-skills" aria-labelledby="quick-skill-heading">
      <h3 id="quick-skill-heading">Skill checks</h3>
      <form onSubmit={event => { event.preventDefault(); onSearch(query) }}>
        <label className="sr-only" htmlFor="preview-query">Search skills</label>
        <input type="search" id="preview-query" ref={searchInput} placeholder="Search skills" value={query}
          onChange={event => setQuery(event.target.value)} />
        <button type="submit" className="text-button">View all skills</button>
      </form>
      <p className="status" role="status">
        {search ? (count ? `${count} check${count === 1 ? '' : 's'} found.` : 'No skills match.')
          : favorites.length ? `Favorites${favorites.length > 4 ? ' · First 4' : ''}` : 'Highest ranks · Star skills to pin them here'}
      </p>
      {matches.map(row => <SkillRow key={row.skill.id} {...row} compact onRoll={onRoll}
        removalFocus={!search ? searchInput : null} onToggleFavorite={onToggleFavorite} />)}
      <AbilityChecks abilityChecks={abilityChecks} character={character} activeArmor={activeArmor} onRoll={onRoll} />
    </section>
  )
}

export function Skills({ situationalAbilities, character, favoriteSkills = [], onToggleFavorite, query = '', filter = 'all', onSearch, onFilter, onSaveSkillModifiers, onRoll, skillsLocation, activeArmor }) {
  const heading = useRef(null)
  const searchInput = useRef(null)
  useLayoutEffect(() => {
    if (skillsLocation?.target === 'section-heading') heading.current.focus()
    if (skillsLocation?.target === 'skill-search') searchInput.current.focus()
  }, [skillsLocation])
  const { class: classCap, crossClass } = character.rankCaps
  const search = query.trim().toLowerCase()
  const matches = skillRows(character, activeArmor, search, filter, favoriteSkills)
  const abilityChecks = filter === 'all'
    ? skillAbilityChecks(character).filter(check => check.name.toLowerCase().includes(search))
    : []

  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1} ref={heading}>Skills</h2>
      {situationalAbilities}
      <div className="filters">
        <div>
          <label htmlFor="skill-search">Search skills</label>
          <input id="skill-search" type="search" ref={searchInput} value={query} onChange={event => onSearch(event.target.value)} />
        </div>
        <div>
          <label htmlFor="skill-filter">Filter</label>
          <select id="skill-filter" value={filter} onChange={event => onFilter(event.target.value)}>
            <option value="all">All skills</option>
            <option value="favorites">Favorites</option>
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
      <div className="skill-list">
        {matches.map(row => <SkillRow key={row.skill.id} {...row} onRoll={onRoll}
          removalFocus={filter === 'favorites' ? searchInput : null}
          onToggleFavorite={onToggleFavorite} onSaveSkillModifiers={onSaveSkillModifiers} />)}
        {!matches.length && !abilityChecks.length && <p>
          {filter === 'favorites' && !search ? 'No favorite skills yet. Star a skill in All skills to add it here.' : 'No skills match.'}
        </p>}
      </div>
      <AbilityChecks abilityChecks={abilityChecks} character={character} activeArmor={activeArmor} onRoll={onRoll} />
      <span className="sr-only" role="status">
        {matches.length} skill{matches.length === 1 ? '' : 's'} found.
        {abilityChecks.length > 0 && ` ${abilityChecks.length} untrained ability checks found.`}
      </span>
    </section>
  )
}
