import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { activationCheck } from '../ability-activation.js'
import { Disclosure } from '../components/disclosure.jsx'
import { Breakdown } from '../components/totals.jsx'
import { attachmentCapacity, surgeryCheck, surgeryOutcome, surgeryTerms, surgicalActor } from '../../../../packages/rules/cyber-surgery.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { consumeRoll } from '../../../../packages/rules/activations.js'

export function CyberSurgery({ character, onSaveWork, onRoll, activeArmor }) {
  const [count, setCount] = useState(String(character.cyberneticAttachments ?? 0))
  const [notice, setNotice] = useState('')
  const [operation, setOperation] = useState('Install')
  const [facility, setFacility] = useState(false)
  const [immune, setImmune] = useState(false)
  const [result, setResult] = useState(null)
  const capacity = attachmentCapacity(character, count.trim() === '' ? NaN : Number(count))
  const { blocked, kit, penalties } = surgeryTerms(character, facility)
  const check = surgeryCheck(activationCheck(surgicalActor(character), { skill: 'treat-injury' }, activeArmor), penalties)
  const unsurgical = operation === 'Remove without surgery'
  function perform(take10) {
    const hours = onRoll({ label: 'Cybernetic surgery · Hours', dice: '1d4' })
    if (hours == null) return
    function finish(total, failed = false) {
      setResult({ operation, total, hours, failed, ...surgeryOutcome({ total, failed, immune }) })
    }
    if (take10) {
      const updated = consumeRoll(character, check.targets)
      if (updated !== character) setNotice(onSaveWork(updated))
      finish(10 + check.modifier)
    } else {
      let called = false
      const total = onRoll({ ...check, label: 'Cybernetic surgery · ' + operation + ' · DC 20', dice: '1d20',
        onNatural: (_, failed, final) => { called = true; finish(final, failed) } })
      if (!called && total != null) finish(total)
    }
  }
  function rollInjury(outcome) {
    const damage = onRoll({ label: 'Cybernetics · ' + outcome.injury, dice: '1d4' })
    if (damage != null) setResult({ ...outcome, damage })
  }
  return <Disclosure label="Cybernetic surgery and attachments">
    <div className="ability-form">
      <h4>Your attachments</h4>
      <p>Safe limit {capacity.limit ?? 'unknown'} · Constitution {signedModifier(capacity.con)} · Cybertaker +{capacity.extra}</p>
      <label>Attachments that count toward capacity<input type="number" min="0" step="1" value={count}
        onChange={e => { setCount(e.target.value); setNotice('') }} /></label>
      <small>Exclude advanced artificial organs, advanced prosthetic arms and legs, and prosthetic enhancers.</small>
      <button type="button" disabled={!capacity.valid || !onSaveWork}
        onClick={() => setNotice(onSaveWork({ ...character, cyberneticAttachments: Number(count) }))}>Save attachment count</button>
      {notice && <p role="status">{notice}</p>}
      {capacity.excess > 0 && <p>Apply {capacity.excess} negative {capacity.excess === 1 ? 'level' : 'levels'} manually until the excess is removed.
        Each imposes −1 on skill checks, ability checks, attacks and saves. Reduce level or HD by one for level-based effects
        and lose one highest-level spell and psionic power per negative level if applicable.</p>}
      <p>With any attachment, even an exempt one, apply 50% extra electrical attack damage manually unless protected by an anti-shock implant.</p>
      <h4>Treat another living patient</h4>
      <p>Record changes on the patient’s sheet. Confirm clinic access for PL 6 and named prototype approval for PL 7. Higher levels are reference only.</p>
      <label>Procedure<select value={operation} onChange={e => { setOperation(e.target.value); setResult(null) }}>
        <option>Install</option><option>Remove</option><option>Remove without surgery</option>
      </select></label>
      <label><input type="checkbox" checked={immune} onChange={e => setImmune(e.target.checked)} />
        Patient has Ultra Immune System</label>
      {unsurgical ? <button type="button" disabled={!onRoll || !!blocked}
        onClick={() => rollInjury({ operation, ...surgeryOutcome({ unsurgical, immune }) })}>Roll unsurgical removal injury</button> : <>
        {kit ? <p>Carrying a surgery kit.</p> : <label>
          <input type="checkbox" checked={facility} onChange={e => setFacility(e.target.checked)} />
          Borrowed surgery kit or surgical facility</label>}
        {check ? <>
          <strong>Treat Injury {signedModifier(check.modifier)} · DC 20 · <DiceText>1d4</DiceText> hours</strong>
          <Breakdown rows={check.rows} />
          <button type="button" disabled={!!blocked || !onRoll} onClick={() => perform(false)}>Roll cybernetic surgery</button>
          <button type="button" disabled={!!blocked || !onRoll || !onSaveWork} onClick={() => perform(true)}>Take 10 when permitted · {10 + check.modifier}</button>
        </> : <p>Treat Injury check unavailable.</p>}
      </>}
      {blocked && <p>{blocked}</p>}
      {result && <div role="status">
        <strong>{result.operation}{result.hours != null && ' · ' + result.hours + ' h · ' + result.total + ' vs DC 20 · ' +
          (result.success ? 'Success' : result.failed ? 'Failed by Jinx' : 'Failure')}</strong>
        {result.fatigue != null && <p>Patient fatigue · {result.fatigue} hours</p>}
        {result.injury && <p><DiceText>{result.damage ?? '1d4'}</DiceText> {result.injury}
          {result.damage == null && <button type="button" disabled={!!blocked || !onRoll} onClick={() => rollInjury(result)}>Roll patient injury</button>}</p>}
      </div>}
      <small>Future pp. 13, 16, 33, 193–194 · Core pp. 75–76</small>
    </div>
  </Disclosure>
}
