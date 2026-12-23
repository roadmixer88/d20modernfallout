import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { Nonlethal } from './nonlethal.jsx'
import { applyDamage, damageReduction, delayDamage, delayRounds, massiveDamageThreshold, radiationDamage,
  reflexDamage, saveSucceeded, setRadiationDamage, temporaryHitPoints } from '../../../../packages/rules/damage.js'
import { saveTargets, savingThrow } from '../../../../packages/rules/character-totals.js'

export function Damage({ character, activeArmor, onDamageChange, onDelayDamage, onRoll, history, latestRoll, onResolveRoll }) {
  const [type, setType] = useState('physical')
  const [mode, setMode] = useState('none')
  const [pending, setPending] = useState(null)
  const massive = character.conditions?.find(c => c.kind === 'massive-damage')
  const rounds = delayRounds(character)
  const [status, setStatus] = useState('')
  const [radiationStatus, setRadiationStatus] = useState('')
  const physical = type === 'physical' ? true : type === 'internal' ? false : type
  const reduction = damageReduction(character, activeArmor, physical)
  const temporary = temporaryHitPoints(character)
  const radiation = radiationDamage(character)
  const { immune, threshold, rows } = massiveDamageThreshold(character)
  const rollReflex = mode === 'area' || mode === 'other'
  const current = pending && latestRoll?.id !== pending.previous && latestRoll?.targets?.includes('damage.' + pending.name)
  const success = current && saveSucceeded(latestRoll, pending.dc)
  const reflex = current && pending.name === 'Reflex'
    ? reflexDamage(character, activeArmor, pending.amount, success, mode === 'area') : null
  const check = current && `${pending.name} ${latestRoll.result} vs DC ${pending.dc} · ${success ? 'Success' : 'Failure'}`

  function rollSave(name, dc, amount) {
    const against = name === 'Fortitude' ? massive?.against : undefined
    const save = savingThrow(character, name, { activeArmor, against })
    if (save.modifier == null) return setStatus('No ' + name + ' modifier recorded. Resolve this save manually.')
    const result = onRoll({ label: name + ' vs DC ' + dc, dice: '1d20', ...save,
      targets: [...saveTargets(name, against), 'damage.' + name] })
    if (result == null) return setStatus('Unable to roll ' + name + '.')
    setPending({ name, dc, amount, previous: latestRoll?.id })
    setStatus('')
  }

  function finishMassive(manual) {
    const failed = !manual && !success
    const result = onDamageChange(character.conditions.filter(c => c !== massive),
      failed ? Math.min(character.hp, -1) : character.hp)
    if (result?.ok === false) return setStatus(result.message)
    if (current) onResolveRoll?.()
    setStatus([manual ? 'Massive damage check dismissed.' :
      check + (failed ? ' · Massive damage reduced HP to −1.' : ' · No additional damage.'), result?.message].filter(Boolean).join(' '))
    setPending(null)
  }

  function takeDamage(event) {
    event.preventDefault()
    if (massive) return
    const field = event.currentTarget.elements.damage
    const amount = field.valueAsNumber
    if (!Number.isSafeInteger(amount) || amount <= 0) return setStatus('Enter a positive whole number.')
    if (rollReflex && !reflex) {
      const dc = event.currentTarget.elements.reflexDC.valueAsNumber
      if (!Number.isSafeInteger(dc) || dc < 1) return setStatus('Enter a positive whole number for the DC.')
      return rollSave('Reflex', dc, amount)
    }
    const saved = reflex ?? (mode !== 'none' && reflexDamage(character, activeArmor, amount, mode !== 'failed', mode === 'area-saved'))
    const incoming = saved ? saved.damage : amount
    if (event.nativeEvent.submitter?.value === 'delay') {
      const delayed = delayDamage(character, incoming, physical, activeArmor)
      if (delayed.error) return setStatus(delayed.error)
      setStatus(onDelayDamage(delayed))
      if (reflex) onResolveRoll?.()
      setPending(null)
      field.value = ''
      setMode('none')
      return
    }
    const { hp, conditions } = applyDamage(character, activeArmor, incoming, physical, { combat: true })
    if (!Number.isSafeInteger(hp)) return setStatus('Check current HP and enter a smaller damage amount.')
    const result = onDamageChange(conditions, hp)
    if (result?.ok === false) return setStatus(result.message)
    const spent = temporary - temporaryHitPoints({ conditions })
    if (reflex) onResolveRoll?.()
    setPending(null)
    setStatus([reflex && check, saved && `${saved.source} · ${incoming} before DR`,
      `${Math.min(reduction, incoming)} prevented · ${spent} temporary HP used · ${character.hp - hp} HP lost.`,
      result?.message].filter(Boolean).join(' · '))
    field.value = ''
    setMode('none')
  }

  function saveRadiation(event) {
    event.preventDefault()
    const amount = event.currentTarget.elements.radiationDamage.valueAsNumber
    if (!Number.isSafeInteger(amount) || amount < 0) return setRadiationStatus('Enter zero or a positive whole number.')
    const result = onDamageChange(setRadiationDamage(character, amount), character.hp)
    setRadiationStatus(result?.message ?? (amount ? 'Radiation damage recorded.' : 'Radiation damage cleared.'))
  }

  return (
    <>
      <h3>Damage</h3>
      <p>Current HP {character.hp}{temporary > 0 && <> · Temporary HP {temporary}</>} · Applicable DR {reduction}</p>
      <details className="incoming-damage">
        <summary><span>Incoming damage</span>{reflex && <strong>Reflex rolled · Finish hit</strong>}</summary>
        {immune ? <p>Ignore Massive Damage · Glowing One</p> : threshold != null &&
          <p>Massive damage threshold {threshold} · {rows.map(([label, value]) => label + ' ' + value).join(' + ')}</p>}
        <form className="gear-form" onSubmit={takeDamage}>
          <div className="gear-fields">
            <label>Incoming damage
              <input type="number" name="damage" required min="1" step="1" readOnly={Boolean(reflex)} />
            </label>
            <label>Damage type
              <select name="damageType" value={type} disabled={Boolean(reflex)} onChange={event => setType(event.target.value)}>
                <option value="physical">Physical weapon</option>
                <option value="energy">Energy or laser</option>
                <option value="electrical">Electrical</option>
                <option value="fire">Fire hit against armor</option>
                <option value="armor">Other hit against armor</option>
                <option value="internal">Internal damage</option>
              </select>
            </label>
            <label>Reflex for half
              <select name="damageSave" value={mode} disabled={Boolean(reflex)} onChange={event => setMode(event.target.value)}>
                <option value="none">No save or already adjusted</option>
                {onRoll && <option value="area">Roll for area damage</option>}
                {onRoll && <option value="other">Roll for other damage</option>}
                <option value="area-saved">Succeeded against area damage</option>
                <option value="saved">Succeeded against other damage</option>
                <option value="failed">Failed</option>
              </select>
            </label>
            {rollReflex && <label>Reflex DC
              <input type="number" name="reflexDC" required min="1" step="1" readOnly={Boolean(reflex)} />
            </label>}
          </div>
          {mode !== 'none' && <p className="source">Enter the full damage before the save and DR. Use Defensive Roll separately.</p>}
          {reflex && <p role="status">{check} · {reflex.source} · <DiceText>{reflex.damage}</DiceText> before DR</p>}
          <button type="submit" disabled={Boolean(massive)}>{rollReflex && !reflex ? 'Roll Reflex' : 'Take damage'}</button>
          {onDelayDamage && rounds > 0 && !massive && (!rollReflex || reflex) &&
            <button type="submit" value="delay">Delay damage · {rounds} rounds (once daily)</button>}
          {reflex && <button type="button" onClick={() => { setPending(null); onResolveRoll?.() }}>Cancel hit</button>}
        </form>
      </details>
      {status && <p role="status" className="status">{status}</p>}
      {massive && <div className="gear-form">
        <p>Massive damage · Fortitude DC 15. Failure reduces HP to −1.</p>
        {current && pending.name === 'Fortitude'
          ? <><p role="status">{check}</p><button type="button" onClick={() => finishMassive(false)}>Apply Fortitude result</button></>
          : onRoll && <button type="button" onClick={() => rollSave('Fortitude', 15)}>Roll Fortitude</button>}
        <button type="button" onClick={() => finishMassive(true)}>Resolve manually</button>
      </div>}
      <Nonlethal key={character.id} {...{ character, activeArmor, onRoll, history, latestRoll, onResolveRoll }} />
      <details className="radiation-damage">
        <summary><span>Radiation damage</span>{radiation > 0 && <strong>{radiation} CON damage</strong>}</summary>
        <form className="gear-form" onSubmit={saveRadiation}>
          <div className="gear-fields">
            <label>Total Constitution damage from radiation
              <input key={radiation} type="number" name="radiationDamage" required min="0" step="1" defaultValue={radiation} />
            </label>
          </div>
          <p className="source">Enter the total after resolving exposure and saves. Use 0 to clear.</p>
          <button type="submit">Save radiation damage</button>
          <p role="status" className="status">{radiationStatus}</p>
        </form>
      </details>
    </>
  )
}
