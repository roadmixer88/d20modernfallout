import React, { useLayoutEffect, useRef } from 'react'
import { Breakdown } from '../components/totals.jsx'
import { Disclosure } from '../components/disclosure.jsx'
import { SkillModifiers } from './skill-modifiers.jsx'
import { characterSkills, skillAbilityChecks } from '../../../../packages/compendium/skills.js'
import { signedModifier, skillCheck } from '../../../../packages/rules/skill-check.js'

export function Skills({ character, query = '', filter = 'all', onSearch, onFilter, onSaveSkillModifiers, skillsLocation }) {
  const heading = useRef(null)
  const searchInput = useRef(null)
  useLayoutEffect(() => {
    if (skillsLocation?.target === 'section-heading') heading.current.focus()
    if (skillsLocation?.target === 'skill-search') searchInput.current.focus()
  }, [skillsLocation])
  const { class: classCap, crossClass } = character.rankCaps
  const search = query.trim().toLowerCase()
  const matches = characterSkills(character).filter(skill => skill.name.toLowerCase().includes(search) && (
    filter === 'all' || (filter === 'trained' && skill.trainedOnly && !skill.untrainedUse)
      || (filter === 'armor' && (skill.armorPenalty || skill.armorNote))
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
        {matches.length ? matches.map(skill => {
          const entries = character.skillModifiers?.[skill.id] ?? []
          const check = skillCheck(skill, entries)
          const training = skill.untrainedUse ?? (skill.trainedOnly ? 'Trained only' : 'Untrained use allowed')
          const eligibility = skill.untrainedUse || (skill.trainedOnly ? 'Trained only' : '')
          const summary = [`${skill.ranks} ranks`, check.total, eligibility].filter(Boolean).join(' · ')
          return (
            <Disclosure key={skill.id} label={skill.name} summary={summary}>
              <Breakdown source={skill.source} rows={[
                ['Check modifier', check.total],
                ['Ranks', skill.ranks],
                ['Rank contribution', signedModifier(check.ranks)],
                ['Key ability', skill.ability],
                ['Ability modifier', skill.abilityMod],
                ['Class-skill context', skill.classContext],
                ['Training', training],
                ['Armor penalty', skill.armorNote ?? (skill.armorPenalty ? 'May apply' : 'Does not apply')],
                ...(skill.useNote ? [['Check requirements', skill.useNote]] : []),
                ...check.rows,
                ...entries.map(({ source, amount }, index) => [source, signedModifier(amount), `manual-${index}`]),
              ]} />
              {onSaveSkillModifiers && <SkillModifiers skill={skill} entries={entries}
                onSave={updated => onSaveSkillModifiers(skill.id, updated)} />}
            </Disclosure>
          )
        }) : abilityChecks.length === 0 && <p>No skills match.</p>}
      </div>
      {abilityChecks.length > 0 && (
        <section aria-labelledby="untrained-checks">
          <h3 id="untrained-checks">Untrained ability checks</h3>
          {abilityChecks.map(({ id, name, ability, abilityMod, use, source }) => (
            <Disclosure key={id} label={name} summary={`${ability} check · ${abilityMod ?? 'Not recorded'}`}>
              <p>{use}</p>
              {source && <p className="source">{source}</p>}
            </Disclosure>
          ))}
        </section>
      )}
      <span className="sr-only" role="status">
        {matches.length} skill{matches.length === 1 ? '' : 's'} found.
        {abilityChecks.length > 0 && ` ${abilityChecks.length} untrained ability checks found.`}
      </span>
    </section>
  )
}
