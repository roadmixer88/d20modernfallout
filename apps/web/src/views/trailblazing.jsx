import React, { useRef, useState } from 'react'
import { canTrailblaze, trailblazing } from '../../../../packages/rules/trailblazing.js'
import { consumeRoll } from '../../../../packages/rules/activations.js'
import { combatActionBlock } from '../../../../packages/rules/total-defense.js'
import { activationCheck } from '../ability-activation.js'

export function Trailblazing({ character, activeArmor, onRoll, onSaveWork }) {
  const [hours, setHours] = useState('')
  const [eligible, setEligible] = useState(false)
  const [result, setResult] = useState()
  const latest = useRef(0)
  if (!canTrailblaze(character)) return null
  const check = activationCheck(character, { skill: 'survival' }, activeArmor)
  const blocked = combatActionBlock(character)
  const disabled = !eligible || !check || !!blocked || !(Number(hours) > 0)
  function takeTen() {
    latest.current++
    const updated = consumeRoll(character, check.targets)
    const status = updated !== character && onSaveWork(updated)
    setResult({ total: 10 + check.modifier, warning: status !== 'Saved.' && status })
  }
  function roll() {
    const attempt = ++latest.current
    onRoll({ ...check, label: 'Trailblazing · Survival', dice: '1d20',
      onNatural: (_, failed, total) => {
        if (attempt === latest.current) setResult({ total, failed })
      } })
  }
  const travel = trailblazing(Number(hours), result?.total, result?.failed)
  return <details className="trailblazing">
    <summary>Trailblazing</summary>
    <div className="ability-form">
      <p>Survival 15 saves 25% of travel time. At 25 you save 50%. Include nearby companions, excluding anyone following behind.</p>
      <label><input type="checkbox" checked={eligible} onChange={e => {
        latest.current++
        setResult(undefined)
        setEligible(e.target.checked)
      }} />
        Long-distance travel in poor weather or difficult terrain</label>
      <label>Usual travel hours<input type="number" min="0" step="any" value={hours}
        onChange={e => setHours(e.target.value)} /></label>
      <button type="button" disabled={disabled} onClick={roll}>Roll Survival</button>
      <button type="button" disabled={disabled} onClick={takeTen}>Take 10{check && ' · ' + (10 + check.modifier)}</button>
      <p role="status">{blocked || (eligible && travel &&
        <>Survival {result.total}{result.failed && ' (Jinx failure)'} · {travel.reduction}% reduction · {travel.hours} hours</>)} {result?.warning}</p>
      <small>Record elapsed time and supplies separately. <a href="/compendium/guide-classes.html#explorer-trailblazing" target="_blank" rel="noreferrer">Past p. 35 · PAST-01</a></small>
    </div>
  </details>
}
