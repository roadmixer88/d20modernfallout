import React, { useState } from 'react'
import { coverCheck, degrees, mayRetry } from '../../../../packages/rules/cover.js'

const whole = value => Number(value || NaN)

export function Cover({ character, recordRoll }) {
  const [draft, setDraft] = useState({ cover: 0, concealment: 0 })
  const [roll, setRoll] = useState(null)
  function change(key, value) {
    setRoll(null)
    const next = { ...draft, [key]: value }
    if (key !== 'located' && key !== 'dodged') next.located = false
    if (key !== 'dodged' && key !== 'located') next.dodged = false
    if (key === 'cover' || key === 'creature') next.intervening = ''
    setDraft(next)
  }
  const result = coverCheck({ ...draft, defense: whole(draft.defense), attack: whole(draft.attack),
    intervening: whole(draft.intervening) })
  const degree = (key, name) => <label>{name}
    <select value={draft[key]} onChange={e => change(key, Number(e.target.value))}>
      {degrees.map((label, i) => <option key={label} value={i}>{label}</option>)}
    </select>
  </label>
  const input = (key, name) => <label>{name}
    <input type="number" value={draft[key] ?? ''} onChange={e => change(key, e.target.value)} />
  </label>
  const toggle = (key, label) => <label><input type="checkbox" checked={!!draft[key]}
    onChange={e => change(key, e.target.checked)} /> {label}</label>
  const partial = draft.cover > 0 && draft.cover < 5
  const attempt = retry => {
    const value = recordRoll({ label: retry ? 'Blind-Fight reroll' : 'Concealment', dice: '1d100', modifier: 0 })
    setRoll({ value, retry })
  }
  return <details className="cover-check">
    <summary><span>Cover and concealment</span></summary>
    <p>Use the best applicable cover and highest miss chance separately. If posture improved cover, omit its Defense bonus.</p>
    <div className="gear-fields">
      {degree('cover', 'Physical cover')}
      {degree('concealment', 'Concealment')}
    </div>
    {result.bonus !== null && <>
      <p>Defense +{result.bonus} · Reflex +{result.reflex} against area effects from the opposite side · Miss chance {result.chance}%</p>
      {draft.cover === 4 && <p>Nine-tenths cover · Half damage on a failed Reflex save, none on success.</p>}
      {draft.concealment === 5 && toggle('located', 'Guessed location confirmed')}
      <div className="gear-fields">
        {input('defense', 'Base Defense before cover')}
        <label>Attack result
          <select value={draft.natural ?? ''} onChange={e => change('natural', e.target.value)}>
            <option value="">Compare total</option>
            <option value="miss">Automatic miss</option>
            <option value="hit">Automatic hit</option>
          </select>
        </label>
        {!draft.natural && input('attack', 'Final attack total')}
      </div>
      {partial && !draft.natural && toggle('creature', 'Intervening creature')}
      {partial && !draft.natural && draft.creature && <>
        <p>The creature may forgo Dexterity or dodge bonuses to protect the target.</p>
        <div className="gear-fields">{input('intervening', 'Covering creature Defense')}</div>
        {toggle('dodged', 'Dexterity or dodge alone prevented the creature being hit')}
      </>}
      {result.chance > 0 && toggle('melee', 'Melee attack')}
    </>}
    <p role="status">{result.adjusted != null && 'Adjusted Defense ' + result.adjusted + ' · '}
      {roll ? roll.value + (roll.value <= result.chance ? ' · Concealment miss.' : ' · Target hit.') : result.message}</p>
    {result.reaches && result.chance > 0 && !roll &&
      <button type="button" onClick={() => attempt(false)}>Roll concealment</button>}
    {roll && !roll.retry && mayRetry(character, draft.melee, result.chance, roll.value) &&
      <button type="button" onClick={() => attempt(true)}>Reroll with Blind-Fight</button>}
    {roll && <button type="button" onClick={() => { setRoll(null); setDraft({ ...draft, attack: '', natural: '', dodged: false, located: false }) }}>Next attack</button>}
    <small>Preview only. Resolve the attack and apply any damage separately.</small>
  </details>
}
