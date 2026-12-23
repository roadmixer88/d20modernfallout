import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { eras, zones, exposureTypes, exposurePreset, radiationDegrees, radiationExposure } from '../../../../packages/rules/radiation.js'
import { savingThrow, saveTargets } from '../../../../packages/rules/character-totals.js'
import { RollButton } from '../components/rolls.jsx'

export function Radiation({ character, activeArmor, onRoll, recordRoll }) {
  const [kind, setKind] = useState('area')
  const [intensity, setIntensity] = useState('light')
  const [degree, setDegree] = useState('Low')
  const [rounds, setRounds] = useState('1')
  const [hardness, setHardness] = useState('0')
  const [existing, setExisting] = useState('None')
  const [zone, setZone] = useState('Devastation')
  const [era, setEra] = useState('')
  const [roll, setRoll] = useState(null)
  const preset = kind === 'residual' && !era ? null : exposurePreset(kind, zone, era, roll)
  const timed = preset?.kind === 'area' || preset?.kind === 'source'
  const result = preset && radiationExposure(character, { intensity, degree, existing,
    rounds: timed ? Number(rounds || NaN) : 1, hardness: timed ? Number(hardness || NaN) : 0, ...preset })
  const save = savingThrow(character, 'Fortitude', { activeArmor, against: 'radiation' })
  return <details className="radiation-preview">
    <summary><span>Radiation exposure</span></summary>
    <div className="gear-form gear-fields">
      <label>Exposure type
        <select value={kind} onChange={e => {
          setKind(e.target.value)
          setRoll(null)
          if (e.target.value === 'flash' && zone === 'Crater') setZone('Devastation')
        }}>
          {Object.entries(exposureTypes).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {kind === 'irradiate' && <button type="button" onClick={() =>
        setRoll(recordRoll({ label: 'Irradiate', dice: '1d10', modifier: 0 }))}>Roll Irradiate (1d10)</button>}
      {kind === 'residual' && <label>Campaign era
        <select value={era} onChange={e => setEra(e.target.value)}>
          <option value="">Choose era</option>
          {eras.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>}
      {(kind === 'residual' || kind === 'flash') && <label>Zone
        <select value={zone} onChange={e => setZone(e.target.value)}>
          {zones.slice(kind === 'flash' ? 1 : 0).map(name => <option key={name}>{name}</option>)}
        </select>
      </label>}
      {preset?.degree === 'None' && <small>No residual exposure from this table. Check local hazards with the GM.</small>}
      {timed && preset.intensity && <small>{preset.intensity === 'light' && preset.kind === 'source'
        ? 'mild' : preset.intensity} {preset.kind}</small>}
      {timed && !preset.intensity &&
        <label>Intensity
          <select value={intensity} onChange={e => setIntensity(e.target.value)}>
            <option value="light">{kind === 'source' ? 'Mild' : 'Light'}</option>
            <option value="moderate">Moderate</option>
            <option value="high">High</option>
            <option value="severe">Severe</option>
          </select>
        </label>}
      {timed && <>
        {kind !== 'flash' && <label>Total rounds in 24 hours
          <input type="number" min="0" max="14400" value={rounds} onChange={e => setRounds(e.target.value)} />
        </label>}
        <label>Total cover hardness (0 if none)
          <input type="number" min="0" value={hardness} onChange={e => setHardness(e.target.value)} />
        </label>
        {kind !== 'flash' && <small>Add repeat visits. One minute is 10 rounds. A breached reactor is a moderate source.</small>}
      </>}
      {kind === 'direct' && <label>Attack degree
        <select value={degree} onChange={e => setDegree(e.target.value)}>
          {radiationDegrees.slice(1).map(d => <option key={d}>{d}</option>)}
        </select>
      </label>}
      <label>Existing sickness
        <select value={existing} onChange={e => setExisting(e.target.value)}>
          {radiationDegrees.map(d => <option key={d}>{d}</option>)}
        </select>
      </label>
    </div>
    {kind === 'beam' && <p>Resolve <DiceText>5d6</DiceText> direct damage separately.</p>}
    <p role="status">{result ? <>
      {result.duration && result.duration + ' · '}{result.base}
      {result.covered !== result.base && ' → ' + result.covered + ' after cover'}
      {result.degree !== result.covered && ' → ' + result.degree + ' after protection'}
      {result.dc ? ' · Fortitude DC ' + result.dc : ' · No save'}
    </> : !preset ? (kind === 'irradiate' ? 'Roll to determine exposure.' : 'Choose a campaign era.')
      : 'Enter whole rounds from 0 to 14,400 and nonnegative whole hardness.'}</p>
    {result?.dc && <>
      {activeArmor?.avoidance > 0 && <p>Check suit avoidance in Overview first.</p>}
      <RollButton onRoll={onRoll} label="Fortitude versus radiation" {...save}
        targets={saveTargets('Fortitude', 'radiation')}>Roll Fortitude</RollButton>
      {!result.worsens ? <p>This exposure cannot worsen existing sickness.</p> : <>
        <p>On failure, wait <DiceText>{result.incubation}</DiceText>. Then <DiceText>{result.ignoreDamage ? 'ignore damage' : 'apply ' + result.damage + ' Constitution damage (minimum 0)'}</DiceText>.
          Start daily saves one day later. Each failure resets recovery and repeats any applicable damage. Two consecutive daily successes end ordinary sickness.</p>
        {result.incubationSpec && <RollButton onRoll={recordRoll} label="Radiation incubation (hours)"
          {...result.incubationSpec}>Roll incubation</RollButton>}
        {result.ignoreDamage ? <p>Ignore Radiation prevents damage. Keep tracking buildup.</p> :
          <RollButton onRoll={recordRoll} label="Radiation Constitution damage" {...result.damageSpec}>Roll damage</RollButton>}
      </>}
    </>}
    <p>Preview only. Choose + New note below. Record exposure time, next save and damage due, then pin and save.
      Update total radiation damage once in Combat.</p>
  </details>
}
