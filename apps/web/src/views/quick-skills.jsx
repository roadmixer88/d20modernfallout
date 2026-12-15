import React, { useMemo, useRef, useState } from 'react'
import { skillAbilityChecks } from '../../../../packages/compendium/skills.js'
import { AbilityChecks, quickRows, SkillRow } from './skill-rows.jsx'

export function QuickSkills({ character, activeArmor, onRoll, favoriteSkills = [], onToggleFavorite, onSearch }) {
  const [query, setQuery] = useState('')
  const searchInput = useRef(null)
  const search = query.trim().toLowerCase()
  const abilityChecks = useMemo(() => search
    ? skillAbilityChecks(character).filter(check => check.name.toLowerCase().includes(search)) : [], [character, search])
  const favorites = favoriteSkills.length ? favoriteSkills : null
  const { matches, favoriteCount } = useMemo(() => quickRows(character, activeArmor, search, favorites ?? []),
    [character, activeArmor, search, favorites])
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
          : favoriteCount ? `Favorites${favoriteCount > 4 ? ' · First 4' : ''}` : 'Highest ranks · Star skills to pin them here'}
      </p>
      {matches.map(row => <SkillRow key={row.skill.id} {...row} compact onRoll={onRoll}
        removalFocus={!search ? searchInput : null} onToggleFavorite={onToggleFavorite} />)}
      <AbilityChecks abilityChecks={abilityChecks} character={character} activeArmor={activeArmor} onRoll={onRoll} />
    </section>
  )
}
