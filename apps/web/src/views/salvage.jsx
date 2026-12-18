import React, { useState } from 'react'
import { salvageTargets, salvagePlan, salvageBlock, finishSalvage } from '../../../../packages/rules/salvage.js'
import { consumeRoll } from '../../../../packages/rules/activations.js'
import { featCount } from '../../../../packages/rules/passives.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { activationCheck } from '../ability-activation.js'

const label = name => 'Salvage · Search · ' + name

export function Salvage({ character, roster = [], activeArmor, combatChoices, onRoll, onSaveWork, latestRoll, resolveRoll }) {
  const [name, setName] = useState('')
  const [type, setType] = useState(salvageTargets[0].type)
  const [take, setTake] = useState(0)
  const [notice, setNotice] = useState('')
  const pending = character.salvageCheck
  const ledger = character.salvaged ?? []
  if (!featCount(character, 'Salvage') && !pending && !ledger.length) return null
  const { minutes, bonuses, dc, gain } = salvagePlan(character, type, take)
  const check = activationCheck({ ...character, combatChoices }, { skill: 'search', bonuses }, activeArmor)
  const block = salvageBlock(character, roster, name) || (!check && 'Record Search first.')

  function save(actor) {
    const status = onSaveWork(actor)
    setNotice(status === 'Saved.' ? '' : status)
  }
  function attempt(event) {
    event.preventDefault()
    if (block || !name.trim() || pending) return
    const target = name.trim().replace(/\s+/g, ' ')
    const pendingData = { name: target, type, minutes, take }
    setNotice('')
    if (take) save({ ...consumeRoll(character, check.targets), salvageCheck: { ...pendingData, total: take + check.modifier } })
    else onRoll({ ...check, label: label(target), dice: '1d20', pendingField: 'salvageCheck', pendingData })
  }
  function finish() {
    const updated = finishSalvage(character, roster)
    if (!updated) return setNotice('Check the target and current Wealth before resolving.')
    if (!pending.take && latestRoll?.label === label(pending.name)) resolveRoll()
    save(updated)
    if (updated.salvaged !== character.salvaged) setName('')
  }
  return <details className="salvage" open={!!pending || !!character.salvageMessage}>
    <summary>Salvage · {ledger.length} recovered</summary>
    <p>Use a unique wreck name shared with the party. Confirm previous salvage outside this roster with the GM. The Wealth award includes any parts kept or sold.</p>
    {pending ? <>
      <p>{pending.name} · {pending.type} · {pending.minutes} min · Search {pending.total}
        {pending.failed && ' (Jinx failure)'} vs DC {salvagePlan(character, pending.type, 0)?.dc}</p>
      {latestRoll?.label === label(pending.name) && !latestRoll.resolved && <p>Adjust this roll before resolving, rolling again or reloading the page.</p>}
      <button type="button" onClick={finish}>Resolve salvage</button>
    </> : <form className="ability-form" onSubmit={attempt}>
      <label>Wreck name or location<input name="wreck" required value={name} onChange={e => setName(e.target.value)} /></label>
      <label>Destroyed machine<select name="machine" value={type} onChange={e => setType(e.target.value)}>
        {salvageTargets.map(row => <option key={row.type}>{row.type}</option>)}
      </select></label>
      <label>Search method<select name="method" value={take} onChange={e => setTake(Number(e.target.value))}>
        <option value="0">Roll Search</option><option value="10">Take 10</option><option value="20">Take 20</option>
      </select></label>
      <strong>{minutes} min · Search {signedModifier(check?.modifier)} vs DC {dc} · Wealth +{gain}</strong>
      <div key={JSON.stringify([name, type, take, minutes])}>
        <label><input type="checkbox" name="confirmed" required /> Destroyed, never successfully salvaged, and {minutes} minutes spent on this attempt.</label>
        {!!take && <label><input type="checkbox" name="safe" required /> Conditions allow taking {take}{take === 20
          ? ' with no failure penalty, threats or distractions' : ' (GM permission required if untrained)'}.</label>}
      </div>
      {block && <p role="status">{block}</p>}
      <button disabled={!!block || !name.trim()}>{take ? 'Take ' + take : 'Roll Search'}</button>
    </form>}
    <p role="status">{!pending && character.salvageMessage} {notice}</p>
    {!!ledger.length && <ul>{ledger.map(row => <li key={row.name}>{row.name} · {row.type} · {row.minutes} min · Search {row.total}</li>)}</ul>}
    <small>Track campaign time separately. <a href="/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run"
      target="_blank" rel="noreferrer">Future pp. 14, 33</a> · Core p. 73</small>
  </details>
}
