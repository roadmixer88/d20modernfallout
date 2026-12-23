import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { hunterTraps, trapProfile, trapStep } from '../../../../packages/rules/hunter-traps.js'
import { combatActionBlock } from '../../../../packages/rules/total-defense.js'

function Stats({ profile: p }) {
  return <p>{p.rounds} rounds · Spot DC {p.dc} · Disarm DC {p.dc} · Break or Escape Artist {p.escape ? 'DC ' + p.escape : '—'}
    <br />Up to {p.targets} {p.targets === 1 ? 'target' : 'targets'} · <DiceText>{p.dice ? p.dice + ' damage per creature' : 'Medium or Large creatures only'}</DiceText></p>
}

const title = p => (p.level === 8 ? '8 · Set Ambush' : '5 · Set Trap') + ' · ' + p.name

export function HunterTraps({ character, save, roll }) {
  const available = hunterTraps(character)
  const traps = character.hunterTraps ?? []
  const [selection, select] = useState('')
  const [notice, notify] = useState('')
  const [removing, setRemoving] = useState(null)
  const blocked = combatActionBlock(character)
  const current = available.find(p => p.id === selection) ?? available[0]
  if (!current && !traps.length) return null

  function dispatch(action) {
    const updated = trapStep(character, action, roll)
    if (!updated) return notify('Use a unique trap name and confirm setup.')
    notify(save(updated))
    setRemoving(null)
    return true
  }

  return <details className="hunter-traps">
    <summary>Hunter traps · {traps.filter(t => t.status === 'active').length} active</summary>
    <p>Confirm triggers and affected creatures with the GM. Resolve checks and apply damage at the table. <a href="/compendium/guide-classes.html#hunter-trap-lookup" target="_blank" rel="noreferrer">Trap table · Fallout p. 41</a></p>
    {current && <form className="gear-form" onSubmit={e => {
      e.preventDefault()
      const form = e.currentTarget
      if (dispatch({ type: 'set', profile: current.id, name: form.elements.location.value, ready: form.elements.ready.checked })) {
        form.elements.location.value = ''
        form.elements.ready.checked = false
      }
    }}>
      <label>Trap profile<select value={current.id} onChange={e => select(e.target.value)}>
        {available.map(p => <option key={p.id} value={p.id}>{title(p)}</option>)}
      </select></label>
      <Stats profile={current} />
      <label>Trap name or location<input name="location" required /></label>
      <label key={current.id}><input type="checkbox" name="ready" required /> Spent {current.rounds} rounds setting this trap</label>
      {blocked && <p>{blocked}</p>}
      <button disabled={!!blocked}>Record active trap</button>
    </form>}
    <p role="status">{notice}</p>
    {traps.map(({ name, profile, status, damage, count }) => {
      const p = trapProfile(profile)
      return <fieldset key={name}>
        <legend>{name} · {status}</legend>
        {p && <><strong>{title(p)}</strong><Stats profile={p} /></>}
        {status === 'triggered' && <p>Targets affected · {count}{damage?.length > 0 && ' · Damage in target order · ' + damage.join(', ')}</p>}
        {p && status === 'active' && <form className="gear-form" onSubmit={e => {
          e.preventDefault()
          dispatch({ type: 'trigger', name, count: Number(e.currentTarget.elements.count.value) })
        }}>
          <label>Confirmed targets<select name="count" required defaultValue="">
            <option value="">Choose count</option>
            {Array.from({ length: p.targets + 1 }, (_, i) => <option key={i}>{i}</option>)}
          </select></label>
          <button>{p.dice ? 'Trigger and roll damage' : 'Mark triggered'}</button>
          <button type="button" onClick={() => dispatch({ type: 'disable', name })}>Mark disabled</button>
        </form>}
        {removing === name ? <>
          <button type="button" onClick={() => dispatch({ type: 'remove', name })}>Confirm removal of {name}</button>
          <button type="button" onClick={() => setRemoving(null)}>Cancel</button>
        </> : <button type="button" onClick={() => setRemoving(name)}>Remove trap record</button>}
      </fieldset>
    })}
  </details>
}
