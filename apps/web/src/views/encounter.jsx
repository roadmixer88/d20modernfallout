import React, { useState } from 'react'
import { rating, encounterLevel, partyAward } from '../../../../packages/rules/encounter.js'

const kinds = {
  creature: 'Listed CR', skill: 'Essential unopposed skill DC',
  once: 'One-time hazard · number of d6', ongoing: 'Ongoing hazard · d6 per round',
  slow: 'Ongoing hazard · slower than once a round',
}
const intervals = ['1d6 per minute', '1d6 per five rounds', '1d6 per two rounds']
const integer = text => /^\d+$/.test(text) ? Number(text) : NaN

export function Encounter() {
  const [entries, setEntries] = useState([])
  const [kind, choose] = useState('creature')
  const [value, enter] = useState('')
  const [noSave, setNoSave] = useState(false)
  const [magical, setMagical] = useState(false)
  const [divisor, setDivisor] = useState(1)
  const [advantage, setAdvantage] = useState(0)
  const [levels, setLevels] = useState('')
  const [override, setOverride] = useState('')
  const hazard = !['creature', 'skill'].includes(kind)
  const cr = rating(kind, integer(value), noSave, magical)
  const encounter = encounterLevel(entries.map(entry => entry.cr), divisor, advantage)
  const participants = levels.trim().split(/[,\s]+/).map(integer)
  const level = override === '' ? encounter?.level : integer(override)
  const award = partyAward(level, participants)
  function add() {
    const label = kind === 'slow' ? intervals[Number(value) - 1] : kinds[kind] + ' ' + value
    const extra = [noSave && 'no save', magical && 'magical'].filter(Boolean)
    setEntries([...entries, { cr, label: [label, ...extra].join(' · ') }])
  }
  return <details className="encounter">
    <summary>Encounter level and XP</summary>
    <p>Count independent obstacles faced together. Exclude incidental checks and checks opposed by a foe already counted.</p>
    <div className="gear-fields">
      <label>Obstacle<select name="kind" value={kind} onChange={e => {
        choose(e.target.value)
        enter(e.target.value === 'slow' ? '1' : '')
        setNoSave(false)
        setMagical(false)
      }}>
        {Object.entries(kinds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      {kind === 'slow' ? <label>Interval<select value={value} onChange={e => enter(e.target.value)}>
        {intervals.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
      </select></label> : <label>{kinds[kind]}<input name="rating" type="number" min={hazard ? 1 : 0} value={value} onChange={e => enter(e.target.value)} /></label>}
    </div>
    {hazard && <div>
      {kind !== 'once' && <p>Use ongoing damage only for at least two potential exposure intervals.</p>}
      <label><input type="checkbox" checked={noSave} onChange={e => setNoSave(e.target.checked)} /> No save (+1 CR)</label>
      <label><input type="checkbox" checked={magical} onChange={e => setMagical(e.target.checked)} /> Magical (+1 CR)</label>
    </div>}
    <button type="button" disabled={cr == null} onClick={add}>Add obstacle{cr != null && ' · CR ' + cr}</button>
    <ol>{entries.map((entry, index) => <li key={index}>{entry.label} · CR {entry.cr}{' '}
      <button type="button" onClick={() => setEntries(entries.filter((_, i) => i !== index))}>Remove obstacle {index + 1}</button>
    </li>)}</ol>
    <div className="gear-fields">
      <label>Threat<select name="threat" value={divisor} onChange={e => setDivisor(Number(e.target.value))}>
        <option value="1">High</option><option value="2">Low · half</option><option value="4">None · quarter</option>
      </select></label>
      <label>Opposition<select name="advantage" value={advantage} onChange={e => setAdvantage(Number(e.target.value))}>
        <option value="0">Even</option><option value="1">Advantage (+⅓)</option><option value="-1">Disadvantage (−⅓)</option>
      </select></label>
    </div>
    <p role="status">{encounter ? 'Average CR ' + encounter.mean + ' · Count adjustment +' + encounter.adjustment +
      ' · Adjusted EL ' + encounter.level : 'Add obstacles or use a GM-provided encounter level.'}</p>
    <div className="gear-fields">
      <label>GM override (EL 0–20)<input type="number" name="override" min="0" max="20" value={override} onChange={e => setOverride(e.target.value)} /></label>
      <label>Participating effective levels<input name="levels" placeholder="4, 5, 6" value={levels} onChange={e => setLevels(e.target.value)} /></label>
    </div>
    <p role="status">{award ? 'EL ' + level + (override && ' (GM override)') + ' · Party level ' + award.average + ' · ' +
      (award.total == null ? 'No recommended award.' : award.total + ' XP total · ' + award.share + ' XP each')
      : 'Enter EL 0–20 and one positive whole level per participant. Separate with commas or spaces. Average must be 1–20.'}</p>
    <small>Preview only. Record the resolved challenge once, including goals achieved by negotiation or skills.
      Use Progression → Record XP for each participant. Core pp. 206–210 · CORE-30.</small>
  </details>
}
