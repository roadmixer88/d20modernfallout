import React from 'react'
import { Breakdown } from '../components/totals.jsx'
import { Disclosure } from '../components/disclosure.jsx'

export function Skills({ character, query = '', filter = 'all', onSearch, onFilter }) {
  const { class: classCap, crossClass } = character.rankCaps
  const search = query.trim().toLowerCase()
  const matches = character.skills.filter(skill => skill.name.toLowerCase().includes(search) && (
    filter === 'all' || (filter === 'trained' && skill.trainedOnly) || (filter === 'armor' && skill.armorPenalty)
  ))

  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Skills</h2>
      <div className="filters">
        <div>
          <label htmlFor="skill-search">Search skills</label>
          <input id="skill-search" type="search" value={query} onChange={event => onSearch(event.target.value)} />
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
      <p>Advancement rank caps · Class {classCap} / Cross-class {crossClass}</p>
      <div>
        {matches.length ? matches.map(skill => (
          <Disclosure key={skill.name} label={skill.name} summary={`${skill.ranks} ranks · ${skill.total}`}>
            <Breakdown source={skill.source} rows={[
              ['Ranks', skill.ranks],
              ['Key ability', skill.ability],
              ['Ability modifier', skill.abilityMod],
              ['Class-skill context', skill.classContext],
              ['Training', skill.trainedOnly ? 'Trained only' : 'Untrained use allowed'],
              ['Armor penalty', skill.armorPenalty ? 'May apply' : 'Does not apply'],
              ...(skill.modifiers ?? []),
            ]} />
          </Disclosure>
        )) : <p>No skills match.</p>}
      </div>
      <span className="sr-only" role="status">{matches.length} skill{matches.length === 1 ? '' : 's'} found.</span>
    </section>
  )
}
