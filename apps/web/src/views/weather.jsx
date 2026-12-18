import React, { useState } from 'react'
import { enduranceCheck, weatherSave } from '../../../../packages/rules/weather.js'
import { featCount } from '../../../../packages/rules/passives.js'
import { combatActionBlock } from '../../../../packages/rules/total-defense.js'
import { activationCheck } from '../ability-activation.js'
import { RollButton } from '../components/rolls.jsx'
import { Disclosure } from '../components/disclosure.jsx'

export function Weather({ character, activeArmor, onRoll }) {
  const [result, setResult] = useState('')
  const [movement, setMovement] = useState('half')
  const [temperature, setTemperature] = useState(false)
  const [extremeCold, setExtremeCold] = useState(false)
  const [shared, setShared] = useState(0)
  const save = weatherSave(character, { activeArmor, total: Number(result), movement, temperature, extremeCold, shared })
  const survival = activationCheck(character, { skill: 'survival' }, activeArmor)
  function rollSurvival() {
    let recorded = false
    const total = onRoll({ ...survival, label: 'Survival against severe weather', dice: '1d20',
      onNatural: (_, failed, finalTotal) => {
        recorded = true
        setResult(failed ? '' : finalTotal)
      } })
    if (!recorded) setResult(total ?? '')
  }
  return <><Disclosure label="Weather exposure">
    <div className="ability-form">
      <p>Roll Survival against DC 15 or enter the final check total. Use only the highest Survival bonus here. Leave it out of manual modifiers.</p>
      <label>Survival total<input type="number" value={result} onChange={e => setResult(e.target.value)} /></label>
      <button type="button" disabled={!survival || combatActionBlock(character)} onClick={rollSurvival}>Roll Survival for weather</button>
      <label>Movement<select value={movement} onChange={e => setMovement(e.target.value)}>
        <option value="stationary">Stationary</option>
        <option value="half">Moving up to half speed</option>
        <option value="fast">Moving faster</option>
      </select></label>
      <label><input type="checkbox" checked={temperature || extremeCold} disabled={extremeCold} onChange={e => setTemperature(e.target.checked)} /> Heat or cold</label>
      <label><input type="checkbox" checked={extremeCold} onChange={e => setExtremeCold(e.target.checked)} /> Extreme cold</label>
      <label>Protection from an ally<select value={shared} onChange={e => setShared(Number(e.target.value))}>
        <option value="0">None</option><option value="2">+2</option><option value="4">+4</option>
      </select></label>
      <strong>Survival bonus +{save.bonus} to this save</strong>
      {save.shareCount > 0 && <p>Share +{save.shareBonus} with up to {save.shareCount} {save.shareCount === 1 ? 'ally' : 'allies'}.</p>}
      <RollButton onRoll={onRoll} label="Fortitude against weather" {...save}>Roll Fortitude against weather</RollButton>
      <small>Core PDF pp. 75, 214 · Apply clothing and other exposure modifiers separately.</small>
    </div>
  </Disclosure>
  {!!featCount(character, 'Endurance') && <Disclosure label="Endurance">
    <div className="ability-form">
      <p>Use these checks only for the listed circumstances. For heat and cold use Weather exposure above.</p>
      {[
        ['Swim to avoid hourly fatigue', { skill: 'swim' }],
        ['Constitution to keep running, hold breath or resist starvation and thirst', { ability: 'CON' }],
        ['Fortitude against suffocation or drowning', { save: 'Fortitude' }],
      ].map(([label, spec]) => {
        const check = enduranceCheck(character, activationCheck(character, spec, activeArmor))
        return check && <RollButton key={label} onRoll={onRoll} label={label} {...check}>Roll {label}</RollButton>
      })}
      <small>Core p. 83 · Sleep in light or medium armor without fatigue.</small>
    </div>
  </Disclosure>}
  </>
}
