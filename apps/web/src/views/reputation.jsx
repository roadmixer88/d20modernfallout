import { InlineRoll } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { recognition, reputationBonus } from '../../../../packages/rules/reputation.js'

const initial = { observer: '', modifier: '', situation: '0', die: '', reaction: '' }

export function Reputation({ character }) {
  const [draft, set] = useState(initial)
  const reputation = reputationBonus(character)
  const result = recognition(reputation, draft)
  function update({ target: { name, value } }) {
    set({ ...(name === 'observer' ? initial : draft), reaction: '', [name]: value })
  }
  return <details className="recognition">
    <summary><span>Reputation and recognition</span></summary>
    <div className="gear-form">
      <p>GM check · Core pp. 38–39. Reputation {reputation ?? 'unrecorded'} includes active effects.
        Check any Breakthrough bonuses against this observer first.</p>
      <label>Can the observer recognize the hero?
        <select name="observer" value={draft.observer} onChange={update}>
          <option value="">GM decides</option>
          <option value="impossible">No possible recognition</option>
          <option value="int">Yes · use Intelligence</option>
          <option value="knowledge">Yes · use relevant Knowledge</option>
        </select>
      </label>
      {draft.observer === 'impossible' ? <p role="status">Automatic failure. No roll or adjustment.</p>
        : draft.observer && (reputation == null ? <p>Record Reputation first.</p> : <>
          <label>Observer’s {draft.observer === 'int' ? 'Intelligence' : 'Knowledge'} modifier
            <input name="modifier" type="number" value={draft.modifier} onChange={update} /></label>
          <label>Situation<select name="situation" value={draft.situation} onChange={update}>
            <option value="0">No modifier</option>
            <option value="2">Some fame or notoriety (+2)</option>
            <option value="5">Shared professional or social circle (+5)</option>
            <option value="10">Known far and wide (+10)</option>
          </select></label>
          <div><InlineRoll expression="d20" purpose="recognition" onRoll={die => set({ ...draft, reaction: '', die })} />
            <label>GM’s result<input type="number" name="die" min="1" max="20" value={draft.die} onChange={update} /></label></div>
          <p role="status">{result
            ? result.total + ' vs DC 25 · ' + (result.recognized ? 'Recognized' : 'Unrecognized')
            : 'Enter a whole modifier and a roll from 1 to 20.'}</p>
          {result?.recognized && <>
            <label>GM reaction for this check<select name="reaction" value={draft.reaction} onChange={update}>
              <option value="">Confirm the effect</option>
              <option value="helps">Reputation helps</option>
              <option value="hurts">Reputation hurts</option>
            </select></label>
            {result.adjustment !== 0 && <p role="status">Apply {result.adjustment > 0 ? '+4' : '−4'} manually for this encounter
              on applicable Bluff, Diplomacy, Gather Information, Intimidate or Perform checks against this observer.</p>}
          </>}
        </>)}
      <button type="button" onClick={() => set(initial)}>Clear observer</button>
    </div>
  </details>
}
