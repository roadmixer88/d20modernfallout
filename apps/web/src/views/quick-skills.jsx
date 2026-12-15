import React, { useRef, useState } from 'react'
import { skillAbilityChecks } from '../../../../packages/compendium/skills.js'
import { checkModifier } from '../../../../packages/rules/dice.js'
import { AbilityChecks, SkillRow, skillRows } from './skill-rows.jsx'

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
