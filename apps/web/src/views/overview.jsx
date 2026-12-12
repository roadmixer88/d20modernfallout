import React from 'react'
import { EditField } from '../components/edit-field.jsx'
import { RollButton } from '../components/rolls.jsx'
import { OverviewRow } from '../components/overview-row.jsx'
import { defenseTotal } from '../defense.js'
import { combatStat } from './combat.jsx'
import { conditionHitPointAdjustment, getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { conditionRows, d20ConditionRows, withdrawalSuppressed } from '../../../../packages/rules/conditions.js'
import { checkModifier } from '../../../../packages/rules/dice.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { startingTraits } from '../../../../packages/compendium/character-creation.js'

const saveAbilities = { Fortitude: 'CON', Reflex: 'DEX', Will: 'WIS' }

function SavingThrow({ character, stat, onRoll, activeArmor }) {
  const [name, recorded, details] = stat
  const ability = saveAbilities[name]

  const savedModifier = checkModifier(recorded)
  const { adjustment, rows: abilityRows } = getAbilityCheck(character, ability, activeArmor)
  const rows = (details ?? abilityRows.slice(0, 1)).flatMap(([label, value]) => {
    const amount = checkModifier(value)
    return amount === null ? [] : [[label, amount]]
  })
  const remaining = (savedModifier ?? 0) - rows.reduce((sum, [, amount]) => sum + amount, 0)
  if (remaining) rows.push([details ? 'Other recorded modifiers' : 'Base save and other recorded modifiers', remaining])
  rows.push(...abilityRows.slice(1))
  const target = `save.${name.toLowerCase()}`
  const effects = d20ConditionRows(character, [target, 'save.all'])
  rows.push(...effects)
  const modifier = savedModifier === null ? null : savedModifier + (adjustment ?? 0) + sumRows(effects)
  const displayedStat = modifier !== null
    ? [name, signedModifier(modifier), rows.map(([label, amount], index) => [label, signedModifier(amount), index])]
    : stat
  const radiation = name === 'Fortitude' ? conditionRows(character, [target, `${target}.bonusFromRadX`],
    scope => scope.against === 'radiation') : []
  const extra = radiation.filter(row => !effects.some(other => other[0] === row[0] && other[1] === row[1]))
  return <OverviewRow stat={displayedStat}
    actions={onRoll && <RollButton onRoll={onRoll} label={name} modifier={modifier} rows={rows} />}
    secondaryActions={onRoll && extra.length > 0 && <RollButton onRoll={onRoll} label={`${name} versus radiation`}
      modifier={modifier === null ? null : modifier + sumRows(extra)} rows={[...rows, ...extra]}>Radiation</RollButton>} />
}

const sumRows = rows => rows.reduce((sum, [, amount]) => sum + amount, 0)

function initiativeTotal(character, [label, value, details], activeArmor) {
  const recorded = checkModifier(value)
  if (recorded === null) return [label, value, details ?? [['Recorded initiative', value]]]

  const ability = getAbilityCheck(character, 'DEX', activeArmor)
  const baseline = details ? [...details] : []
  if (!details) {
    if (ability.base !== null) baseline.push(['Dexterity', signedModifier(ability.base)])
    if (character.feats?.some(({ name }) => name === 'Improved Initiative')) baseline.push(['Improved Initiative', '+4'])
    for (const { name } of character.specialAbilities ?? []) {
      const trait = startingTraits.find(trait => trait.name === name)
      const amount = trait?.effects
        .filter(effect => effect.op === 'add' && effect.target === 'initiative' && !effect.scope)
        .reduce((sum, effect) => sum + effect.value, 0)
      if (amount) baseline.push([name, signedModifier(amount)])
    }
  }
  const remaining = recorded - baseline.reduce((sum, [, amount]) => sum + (checkModifier(amount) ?? 0), 0)
  if (remaining || !baseline.length) baseline.push(['Other recorded initiative modifiers', signedModifier(remaining)])

  const changes = [...ability.rows.slice(1), ...conditionRows(character, ['initiative.check'])]
  return [label, signedModifier(recorded + sumRows(changes)), [
    ...baseline, ...changes.map(([name, amount], index) => [name, signedModifier(amount), `initiative-${index}`]),
  ]]
}

function playTotal(character, stat, activeArmor) {
  const [label, value] = stat
  if (label === 'Defense') return defenseTotal(character, stat, activeArmor)
  if (label === 'Initiative') return initiativeTotal(character, stat, activeArmor)
  if (label === 'Max HP') {
    const adjustment = conditionHitPointAdjustment(character)
    const maximum = checkModifier(value)
    if (adjustment && maximum !== null) return [label, Math.max(character.level ?? 1, maximum + adjustment), [
      ...(stat[2] ?? [['Recorded maximum', maximum]]), ['Condition-adjusted Constitution', signedModifier(adjustment)],
    ]]
  }
  if (label !== 'Speed') return stat
  const details = []
  let speed = Number(/^([0-9]+) ft$/.exec(value)?.[1])
  if (!Number.isSafeInteger(speed)) return stat
  if (speed === 30 && activeArmor?.speedFeet < 30) {
    speed = activeArmor.speedFeet
    details.push([`Speed in ${activeArmor.name}`, `${speed} ft`])
  }
  const effects = conditionRows(character, ['movement.speed'])
  speed += sumRows(effects)
  details.push(...effects.map(([source, amount], index) => [source, `${signedModifier(amount)} ft`, index]))
  return details.length ? [label, `${Math.max(0, speed)} ft`, [['Base speed', value], ...details]] : stat
}

function Conditions({ character, onDismiss }) {
  const suppressed = withdrawalSuppressed(character)
  const conditions = character.conditions ?? []
  return <section className="panel conditions" aria-labelledby="conditions-heading">
    <h3 id="conditions-heading">Conditions</h3>
    {conditions.some(condition => condition.durationMinutes != null || condition.durationText) &&
      <p>Durations use in-game time. Dismiss each condition when it ends.</p>}
    {conditions.length ? <ul className="condition-list">
      {conditions.map(({ id, name, description, durationMinutes, durationText, kind }) => {
        const duration = durationText ?? (durationMinutes == null ? null : `${durationMinutes} min`)
        const showDuration = duration && !description?.toLowerCase().includes(duration.toLowerCase())
        return <li className="condition-chip" key={id}>
          <div><strong>{name}</strong>{kind === 'withdrawal' && suppressed && <span> · Suppressed</span>}
            {description && <p>{description}</p>}
            {showDuration && <small>Duration {duration}</small>}
          </div>
          {onDismiss && <button type="button" onClick={() => onDismiss(id)} aria-label={`Dismiss ${name}`}>Dismiss</button>}
        </li>
      })}
    </ul> : <p>No active conditions.</p>}
  </section>
}

export function Overview({ character, onNavigate, onEdit, onPreviewSearch, onRoll, activeArmor, onDismissCondition }) {
  function search(event) {
    event.preventDefault()
    onPreviewSearch(new FormData(event.currentTarget).get('query'))
  }
  const saves = character.saves.filter(([name]) => Object.hasOwn(saveAbilities, name))
  const otherTotals = character.saves.filter(([name]) => !Object.hasOwn(saveAbilities, name))

  return (
    <div className="overview-grid">
      <section className="panel" aria-labelledby="section-heading">
        <h2 id="section-heading" tabIndex={-1}>Overview</h2>
        <h3>Play stats</h3>
        <div className="overview-rows">
          <OverviewRow stat={['Current HP', character.hp]}>
            <EditField field="hp" label="Current HP" value={character.hp} type="number" required onEdit={onEdit} />
          </OverviewRow>
          {character.play.map(stat => {
            const current = playTotal(character, stat, activeArmor)
            return <OverviewRow key={stat[0]} stat={current} actions={onRoll && stat[0] === 'Initiative' &&
              <RollButton onRoll={onRoll} label="Initiative" modifier={checkModifier(current[1])} rows={current[2]} />} />
          })}
          <OverviewRow stat={['Action Points', character.actionPoints]}>
            <EditField field="actionPoints" label="Action Points" value={character.actionPoints}
              type="number" required onEdit={onEdit} />
          </OverviewRow>
        </div>
        <h3>Abilities</h3>
        <div className="overview-rows">
          {character.abilities.map(({ key, name, score, mod }) => {
            const temporary = character.temporary?.[key]
            const { modifier, rows, effectiveScore } = getAbilityCheck(character, key, activeArmor)
            const effects = d20ConditionRows(character)
            const total = modifier === null ? null : modifier + sumRows(effects)
            const summary = `${effectiveScore ?? score} (${modifier == null ? mod : signedModifier(modifier)})`
            const details = [['Base score', score], ...(temporary == null ? [] : [['Temporary score', temporary]]),
              ...[...rows, ...effects].map(([label, value], index) => [
              label, signedModifier(value), index,
            ])]
            return (
              <OverviewRow key={key} stat={[`${name} (${key})`, summary, details]}
                actions={onRoll && <RollButton onRoll={onRoll} label={name} modifier={total} rows={[...rows, ...effects]} />}>
                <EditField field={`temporary-${key}`} label={`Temporary ${name} score`}
                  value={temporary} type="number" onEdit={onEdit} />
              </OverviewRow>
            )
          })}
        </div>
        <h3>Saving throws</h3>
        <div className="overview-rows">{saves.map(stat => (
          <SavingThrow key={stat[0]} character={character} stat={stat} onRoll={onRoll} activeArmor={activeArmor} />
        ))}</div>
        {otherTotals.length > 0 && <>
          <h3>Other totals</h3>
          <div className="overview-rows">{otherTotals.map(stat => <OverviewRow key={stat[0]} stat={stat} />)}</div>
        </>}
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
          <div className="overview-rows">{character.combat.map(stat => (
            <OverviewRow key={stat[0]} stat={combatStat(character, activeArmor, stat)} />
          ))}</div>
          <div className="links">
            <button type="button" className="text-button" onClick={() => onNavigate('combat', 'attacks')}>View attacks</button>
            <button type="button" className="text-button" onClick={() => onNavigate('combat', 'armor')}>View armor</button>
          </div>
        </section>
        <section className="panel">
          <h2>Gear</h2>
          <OverviewRow stat={character.carriedWeight} />
          <button type="button" className="text-button" onClick={() => onNavigate('gear')}>View inventory</button>
        </section>
      </aside>
      <Conditions character={character} onDismiss={onDismissCondition} />
    </div>
  )
}
