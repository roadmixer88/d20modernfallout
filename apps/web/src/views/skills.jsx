import React, { useLayoutEffect, useRef } from 'react'
import { skillAbilityChecks } from '../../../../packages/compendium/skills.js'
import { SkillModifiers } from './skill-modifiers.jsx'
import { VehicleSpeed } from './vehicle-speed.jsx'
import { Trailblazing } from './trailblazing.jsx'
import { ResourceAccess } from './resource-access.jsx'
import { SwimCheck, TumbleCheck } from './water-check.jsx'
import { DetectionCheck } from './detection-check.jsx'
import { NavigateCheck } from './navigate-check.jsx'
import { FieldSurvival } from './field-survival.jsx'
import { Vertical } from './vertical.jsx'
import { JumpCheck } from './jump-check.jsx'
import { EscapeCheck } from './escape-check.jsx'
import { DeviceCheck } from './device-check.jsx'
import { Barter } from './barter.jsx'
import { UrbanTracking } from './urban-tracking.jsx'
import { HunterTraps } from './HunterTraps.jsx'
import { SenseMutation } from './sense-mutation.jsx'
import { Salvage } from './salvage.jsx'
import { AbilityChecks, SkillRow, skillRows } from './skill-rows.jsx'

import { CyberSurgery } from './cyber-surgery.jsx'
import { Workshop } from './workshop.jsx'

export function Skills({ roster, latestRoll, resolveRoll, recordRoll, onSaveWork, situationalAbilities, character, combatChoices, onCombatChange, favoriteSkills = [], onToggleFavorite, query = '', filter = 'all', onSearch, onFilter, onSaveSkillModifiers, onRoll, skillsLocation, activeArmor }) {
  const heading = useRef(null)
  const searchInput = useRef(null)
  useLayoutEffect(() => {
    if (skillsLocation?.target === 'section-heading') heading.current.focus()
    if (skillsLocation?.target === 'skill-search') searchInput.current.focus()
  }, [skillsLocation])
  const { class: classCap, crossClass } = character.rankCaps
  const search = query.trim().toLowerCase()
  const matches = skillRows({ ...character, combatChoices }, activeArmor, search, filter, favoriteSkills)
  const abilityChecks = filter === 'all'
    ? skillAbilityChecks(character).filter(check => check.name.toLowerCase().includes(search))
    : []

  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1} ref={heading}>Skills</h2>
      {situationalAbilities}
      <UrbanTracking key={'urban-' + character.id} character={{ ...character, combatChoices }} activeArmor={activeArmor} onRoll={onRoll} />
      {onSaveWork && <Salvage key={'salvage-' + character.id} {...{ character, roster, activeArmor, combatChoices, onRoll, onSaveWork, latestRoll, resolveRoll }} />}
      {onSaveWork && <SenseMutation key={'sense-' + character.id} {...{ character, activeArmor, combatChoices, onRoll, onSaveWork, latestRoll, resolveRoll }} />}
      {onSaveWork && <Trailblazing key={'travel-' + character.id} {...{ character, activeArmor, onRoll, onSaveWork }} />}
      <VehicleSpeed choices={combatChoices} onChange={onCombatChange} />
      {onSaveWork && <HunterTraps key={'traps-' + character.id} character={character} save={onSaveWork} roll={recordRoll} />}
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
      <span className="sr-only" role="status">
        {matches.length} skill{matches.length === 1 ? '' : 's'} found.
        {abilityChecks.length > 0 && ` ${abilityChecks.length} untrained ability checks found.`}
      </span>
      <div className="skill-list">
        {matches.map(row => <SkillRow key={row.skill.id} {...row} onRoll={onRoll}
          removalFocus={filter === 'favorites' ? searchInput : null}
          onToggleFavorite={onToggleFavorite}>
          {row.skill.id === 'core.skill.disable-device' && <DeviceCheck key={character.id} skill={row.skill} totals={row.totals} />}
          {['Balance', 'Climb'].includes(row.skill.name) && <Vertical key={character.id} {...row} character={character} activeArmor={activeArmor} />}
          {['Listen', 'Search'].includes(row.skill.name) && <DetectionCheck key={character.id} {...row} character={character} />}
          {row.skill.name === 'Navigate' && <NavigateCheck key={character.id} {...row} character={character} />}
          {row.skill.name === 'Survival' && <FieldSurvival key={character.id} character={character} activeArmor={activeArmor} />}
          {row.skill.name === 'Swim' && <SwimCheck key={character.id} character={character} activeArmor={activeArmor} />}
          {row.skill.name === 'Tumble' && <TumbleCheck key={character.id} character={character} />}
          {row.skill.name === 'Jump' && <JumpCheck key={character.id} {...row} character={character} activeArmor={activeArmor} />}
          {row.skill.name === 'Escape Artist' && <EscapeCheck key={character.id} />}
          {row.skill.name === 'Barter' && <Barter key={character.id} />}
          {onSaveSkillModifiers && <SkillModifiers skill={row.skill} entries={row.totals.entries}
            onSave={updated => onSaveSkillModifiers(row.skill.id, updated)} />}
        </SkillRow>)}
        {!matches.length && !abilityChecks.length && <p>
          {filter === 'favorites' && !search ? 'No favorite skills yet. Star a skill in All skills to add it here.' : 'No skills match.'}
        </p>}
      </div>
      {onSaveWork && <React.Fragment key={character.id}>
        <Workshop {...{ character, onSaveWork, activeArmor }} onRoll={recordRoll} />
        <CyberSurgery {...{ character, onSaveWork, onRoll, activeArmor }} />
      </React.Fragment>}
      <AbilityChecks abilityChecks={abilityChecks} character={character} activeArmor={activeArmor} onRoll={onRoll} />
      <ResourceAccess key={'facility-' + character.id} character={character} />
    </section>
  )
}
