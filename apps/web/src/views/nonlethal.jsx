import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { nonlethalHit } from '../../../../packages/rules/nonlethal.js'
import { saveTargets, savingThrow } from '../../../../packages/rules/character-totals.js'

export function Nonlethal({ character, activeArmor, onRoll, history = [], latestRoll, onResolveRoll }) {
  const [amount, setAmount] = useState('')
  const [pending, setPending] = useState(null)
  const [result, setResult] = useState('')
  const current = pending && history.find(entry => entry.targets === pending.targets)
  const adjustable = current && current === latestRoll && !current.resolved
  const con = current ? pending.con : getAbilityCheck(character, 'CON').effectiveScore
  const hit = nonlethalHit(con, amount === '' ? NaN : Number(amount), current)
  const save = savingThrow(character, 'Fortitude', { activeArmor })
  function roll() {
    const targets = [...saveTargets('Fortitude'), 'nonlethal.save']
    if (onRoll({ ...save, dice: '1d20', label: 'Nonlethal Fortitude DC 15', targets }) != null) setPending({ targets, con })
  }
  function finish() {
    if (hit.passed) {
      if (adjustable) onResolveRoll?.()
      setResult('Dazed for 1 round.')
    } else {
      const rounds = onRoll({ label: 'Nonlethal unconsciousness', dice: '1d4', modifier: 1, targets: [] })
      if (rounds == null) return
      setResult('Unconscious for ' + rounds + ' rounds.')
    }
    setPending(null)
  }
  return <details className="nonlethal">
    <summary>Nonlethal damage</summary>
    <p>Check each hit separately against Constitution {hit.con}. HP stays unchanged. Finish before leaving Combat. Track the condition and rounds manually.</p>
    <label>One hit after reductions<input type="number" min="0" value={amount} disabled={!!result || !!current}
      onChange={e => setAmount(e.target.value)} /></label>
    <p role="status"><DiceText>{result || hit.message || (current
      ? 'Fortitude ' + current.result + ' vs DC 15 · ' + (hit.passed ? 'Success' : 'Failure') + (adjustable ? '. Apply any action point before finishing.' : '.')
      : 'Fortitude DC 15. Success dazes for one round. Failure causes unconsciousness for 1d4 + 1 rounds.')}</DiceText></p>
    {result ? <button type="button" onClick={() => { setAmount(''); setResult('') }}>Next hit</button>
      : hit.dc && (current ? <button type="button" onClick={finish}>{hit.passed ? 'Confirm daze' : 'Roll unconscious duration'}</button>
        : onRoll && save.modifier != null && <button type="button" onClick={roll}>Roll nonlethal save</button>)}
  </details>
}
