import React, { useState } from 'react'
import { leaderAttributes } from '../../../../packages/compendium/sidekick.js'
import { sidekickOffer, recordSidekick } from '../../../../packages/rules/sidekick.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'

export function Sidekick({ character, grant, save }) {
  const companion = grant.companion
  const [selected, setSelected] = useState(companion?.attributes ?? [])
  const [name, setName] = useState('')
  const [elapsed, setElapsed] = useState(false)
  const [error, setError] = useState('')
  const offer = sidekickOffer(character, selected)
  function commit(recruit, message) {
    const result = recordSidekick(character, selected, recruit, elapsed)
    if (result.error) return setError(result.error)
    save(result.updated, message)
    setName('')
    setElapsed(false)
    setError('')
  }
  return <details className="sidekick">
    <summary>Sidekick · {companion?.name ?? (companion?.departed ? 'Waiting for replacement' : 'Recruit a follower')}</summary>
    {offer ? <>
      <p>Leader score {offer.score} · Level {offer.level} · Reputation {signedModifier(offer.reputation)}
        {' · '}Charisma {signedModifier(offer.charisma)} · Attributes {signedModifier(offer.adjustment)}</p>
      <p>{offer.maximum ? 'Recruitment level ' + offer.maximum + (offer.listed > offer.maximum ? ' (one below your level)' : '')
        : 'No follower at this leader score.'}</p>
    </> : <p>Record your level, Reputation and Charisma first.</p>}
    <fieldset disabled={!save} className="ability-form">
      <legend>Leader attributes</legend>
      {leaderAttributes.map(({ attribute, modifier }) => <label key={attribute}>
        <input type="checkbox" checked={selected.includes(attribute)} onChange={e =>
          setSelected(e.target.checked ? [...selected, attribute] : selected.filter(a => a !== attribute))} />
        {attribute} {signedModifier(modifier)}
      </label>)}
      <button type="button" onClick={() => commit(undefined, 'Leader attributes saved.')}>Save leader attributes</button>
      {companion?.name ? <>
        <p>{companion.name} joined at level {companion.level}.</p>
        <button type="button" onClick={() => commit(null, 'Sidekick departure recorded.')}>Record departure or death</button>
      </> : <>
        {companion?.departed && <label><input type="checkbox" checked={elapsed} onChange={e => setElapsed(e.target.checked)} />
          About three months have passed since {companion.departed} left or died.</label>}
        <label>Sidekick name<input value={name} onChange={e => setName(e.target.value)} /></label>
        <button type="button" disabled={!name.trim() || !offer?.maximum || !!companion?.departed && !elapsed}
          onClick={() => commit(name, 'Sidekick recruited.')}>Recruit sidekick</button>
      </>}
      {error && <p role="alert">{error}</p>}
    </fieldset>
    <small>Past pp. 19–20, 35–36 · Record one follower. Track the follower’s own statistics separately.</small>
  </details>
}
