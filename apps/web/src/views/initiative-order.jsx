import React, { useState } from 'react'
import { Timing } from './initiative-timing.jsx'
import { initiativeOrder } from '../../../../packages/rules/initiative-order.js'
import { initiativeTotal } from '../initiative.js'
import { RollButton } from '../components/rolls.jsx'
import { signedModifier } from '../../../../packages/rules/skill-check.js'

const integer = value => value === '' ? null : Number(value)

export function InitiativeOrder({ save, resolveRoll, character, roster = [], activeArmor, onRoll }) {
  const [choices, setChoices] = useState(new Map())
  const [guests, setGuests] = useState([])
  const heroes = [character, ...roster.filter(row => row.id !== character.id)]
  const entries = heroes.map(hero => ({
    id: hero.id, before: hero.initiativePlan?.before, delayed: hero.initiativePlan?.delayed, name: hero.name, count: hero.initiativeCount, modifier: hero.initiativeModifier,
    bruiser: hero.specialAbilities?.some(trait => (trait.name ?? trait) === 'Bruiser'),
    ...choices.get(hero.id),
  }))
  const { surprise, pending, turns } = initiativeOrder([...entries, ...guests.map((g, guestIndex) => ({ ...g, guestIndex }))])
  const initiative = character.play.find(([label]) => label === 'Initiative')
  const plan = character.initiativePlan
  const stat = initiative && initiativeTotal(character, initiative, activeArmor)

  function add(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const name = fields.get('combatant').trim()
    const count = integer(fields.get('count'))
    const modifier = integer(fields.get('modifier'))
    if (!name || !Number.isSafeInteger(count) || !Number.isSafeInteger(modifier)) return
    setGuests([...guests, { id: crypto.randomUUID(), name, count, modifier, bruiser: fields.has('bruiser'), unaware: fields.has('unaware') }])
    form.reset()
  }

  return <details className="initiative-order">
    <summary><span>Initiative and surprise{plan?.ready ? ' · Ready pending' : plan?.replacesTurn ? ' · Turn used' : ''}</span></summary>
    {stat && !plan?.ready && !plan?.replacesTurn && <RollButton onRoll={onRoll} label={Number.isSafeInteger(character.initiativeCount) ? 'Initiative again' : 'Initiative'} targets={['initiative.check']}
      modifier={stat[1]} rows={stat[2]}>{Number.isSafeInteger(character.initiativeCount) ? 'Reroll' : 'Roll'} Initiative for {character.name}</RollButton>}
    <p>Each hero keeps their own roll until End combat. Roll when joining. Mark awareness with the GM.
      Until your first opportunity to act, check Flat-footed in Defense.</p>
    {entries.map(row => <label key={row.id ?? 'sample'}>{row.name}
      <select aria-label={'Participation for ' + row.name}
        value={row.excluded ? 'out' : row.unaware ? 'unaware' : 'aware'}
        onChange={e => setChoices(new Map(choices).set(row.id, {
          excluded: e.target.value === 'out', unaware: e.target.value === 'unaware',
        }))}>
        <option value="aware">Aware</option><option value="unaware">Unaware</option><option value="out">Out of combat</option>
      </select>
    </label>)}
    <p role="status">{surprise ? 'Surprise round · aware participants only. One attack or move each.' : 'No surprise round.'}</p>
    {pending.length > 0 && <p>Awaiting initiative · {pending.map(row => row.name).join(', ')}</p>}
    <ol aria-live="polite">{turns.map((row, index) => <li key={index}>
      {row.name} · {row.count}{Number.isSafeInteger(row.modifier) && ' (' + signedModifier(row.modifier) + ')'}
      {row.bruiser && ' · Bruiser'}{row.tie && ' · ' + row.tie}
      {surprise && row.unaware && ' · Skip surprise'}
      {row.guestIndex != null &&
        <button type="button" onClick={() => setGuests(guests.filter((_, i) => i !== row.guestIndex))}>Remove {row.name}</button>}
    </li>)}</ol>
    <p>Opponent entries and participation reset when you switch heroes or leave Combat.</p>
    {(guests.length > 0 || choices.size > 0) && <button type="button" onClick={() => {
      setChoices(new Map())
      setGuests([])
    }}>Clear opponents and reset participation</button>}
    <form onSubmit={add}>
      <div className="gear-fields">
        <label>Opponent or group<input name="combatant" required /></label>
        <label>Initiative result<input name="count" type="number" required /></label>
        <label>Initiative modifier<input name="modifier" type="number" required /></label>
      </div>
      <label><input name="bruiser" type="checkbox" /> Bruiser</label>
      <label><input name="unaware" type="checkbox" /> Unaware</label>
      <button type="submit">Add to order</button>
    </form>
    {save && turns.some(row => row.id === character.id) &&
      <Timing hero={character} turns={turns} save={save} resolveRoll={resolveRoll} />}
    <small>Higher modifier breaks ties. Resolve rerolls and disputed order at the table.
      A round lasts about six seconds. Effects usually end just before their starting count.
    </small>
  </details>
}
