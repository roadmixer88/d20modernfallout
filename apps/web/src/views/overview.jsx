import React from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { EditField } from '../components/edit-field.jsx'
import { RollButton } from '../components/rolls.jsx'
import { Total } from '../components/totals.jsx'
import { defenseTotal } from '../defense.js'
import { combatStat } from './combat.jsx'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { checkModifier } from '../../../../packages/rules/dice.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'

const saveAbilities = { Fortitude: 'CON', Reflex: 'DEX', Will: 'WIS' }

function SavingThrow({ character, stat, onRoll, activeArmor }) {
  const [name, recorded, details] = stat
  const ability = saveAbilities[name]
  if (!ability) return <Total stat={stat} />

  const savedModifier = checkModifier(recorded)
  const { adjustment, rows: abilityRows } = getAbilityCheck(character, ability, activeArmor)
  const rows = (details ?? abilityRows.slice(0, 1)).flatMap(([label, value]) => {
    const amount = checkModifier(value)
    return amount === null ? [] : [[label, amount]]
  })
  const remaining = (savedModifier ?? 0) - rows.reduce((sum, [, amount]) => sum + amount, 0)
  if (remaining) rows.push([details ? 'Other recorded modifiers' : 'Base save and other recorded modifiers', remaining])
  rows.push(...abilityRows.slice(1))
  const modifier = savedModifier === null ? null : savedModifier + (adjustment ?? 0)
  const displayedStat = abilityRows.length > 1 && modifier !== null
    ? [name, signedModifier(modifier), rows.map(([label, amount]) => [label, signedModifier(amount)])]
    : stat
  return <Total stat={displayedStat} actions={<RollButton onRoll={onRoll} label={name} modifier={modifier} rows={rows} />} />
}

function playTotal(character, stat, activeArmor) {
  const [label, value] = stat
  if (label === 'Defense') return defenseTotal(character, stat, activeArmor)
  if (label !== 'Speed' || activeArmor?.speedFeet == null) return stat
  if (value !== '30 ft' || activeArmor.speedFeet >= 30) return stat
  const speed = `${activeArmor.speedFeet} ft`
  return [label, speed, [['Base speed', value], [`Speed in ${activeArmor.name}`, speed]]]
}

export function Overview({ character, onNavigate, onEdit, onPreviewSearch, onRoll, activeArmor }) {
  function search(event) {
    event.preventDefault()
    onPreviewSearch(new FormData(event.currentTarget).get('query'))
  }

  return (
    <div className="overview-grid">
      <section className="panel" aria-labelledby="section-heading">
        <h2 id="section-heading" tabIndex={-1}>Overview</h2>
        <div className="stats">
          <EditField field="hp" label="Current HP" value={character.hp} type="number" required onEdit={onEdit} />
          {character.play.map(stat => (
            <Total key={stat[0]} stat={playTotal(character, stat, activeArmor)} />
          ))}
          <EditField field="actionPoints" label="Action Points" value={character.actionPoints}
            type="number" required onEdit={onEdit} />
        </div>
        <h3>Abilities</h3>
        <div className="abilities">
          {character.abilities.map(({ key, name, score, mod }) => {
            const temporary = character.temporary?.[key]
            const { modifier, rows, armorAdjustment } = getAbilityCheck(character, key, activeArmor)
            const summary = `${score} (${mod})${temporary == null ? '' : ` · Temp ${temporary}`}`
              + (armorAdjustment ? ` · In armor ${signedModifier(modifier)}` : '')
            return (
              <Disclosure key={key} label={`${name} (${key})`} summary={summary}
                actions={<RollButton onRoll={onRoll} label={name} modifier={modifier} rows={rows} />}>
                <EditField field={`temporary-${key}`} label={`Temporary ${name} score`}
                  value={temporary} type="number" onEdit={onEdit} />
              </Disclosure>
            )
          })}
        </div>
        <h3>Saves and other totals</h3>
        <div className="stats">{character.saves.map(stat => (
          <SavingThrow key={stat[0]} character={character} stat={stat} onRoll={onRoll} activeArmor={activeArmor} />
        ))}</div>
      </section>
      <aside className="previews" aria-label="Section previews">
        <section className="panel">
          <h2>Skills</h2>
          <form onSubmit={search}>
            <label htmlFor="preview-query">Search skills</label>
            <div className="edit-controls">
              <input type="search" id="preview-query" name="query" />
              <button type="submit">Search</button>
            </div>
          </form>
          {character.skills.slice(0, 1).map(({ name, ranks, total }) => <p key={name}>{name} · {ranks} ranks · {total}</p>)}
          <button type="button" className="text-button" onClick={() => onNavigate('skills')}>View all skills</button>
        </section>
        <section className="panel">
          <h2>Combat</h2>
          <div className="stats">{character.combat.map(stat => (
            <Total key={stat[0]} stat={combatStat(character, activeArmor, stat)} />
          ))}</div>
          <div className="links">
            <button type="button" className="text-button" onClick={() => onNavigate('combat', 'attacks')}>View attacks</button>
            <button type="button" className="text-button" onClick={() => onNavigate('combat', 'armor')}>View armor</button>
          </div>
        </section>
        <section className="panel">
          <h2>Gear</h2>
          <Total stat={character.carriedWeight} />
          <button type="button" className="text-button" onClick={() => onNavigate('gear')}>View inventory</button>
        </section>
      </aside>
    </div>
  )
}
