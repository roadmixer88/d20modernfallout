import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { pendingAttack } from '../../../../packages/rules/injury-recovery.js'
import { FollowUp } from './attack-options.jsx'
import { NervePinch } from './feat-actions.jsx'
import { nervePinchDC } from '../../../../packages/rules/feat-actions.js'
import { unarmedConfirmation, unarmedDamage, unarmedHit, unarmedProfile } from '../../../../packages/rules/unarmed.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'

const options = [
  ['lethal', 'Lethal damage'],
  ['knockout', 'First attack against a flat-footed opponent'],
  ['alcohol', 'Drunken Master · under the influence of alcohol'],
  ['silent', 'Silent Death · successful Move Silently approach'],
  ['street', 'Streetfighting'],
]

function formula({ dice, modifier, extraDice, multiplier }) {
  if (modifier === null) return 'Unavailable'
  return dice + (modifier ? signedModifier(modifier) : '') + (multiplier ? ' · Increased Damage' : '') +
    (extraDice ? ' + ' + extraDice : '')
}

export function Unarmed({ character, activeArmor, attack, damage, onRoll, streetSpent, unarmedState, onUnarmedChange }) {
  const [local, setLocal] = useState({})
  const state = onUnarmedChange ? unarmedState ?? {} : local
  const { choices = {}, defense = '', last } = state
  const update = changes => (onUnarmedChange ?? setLocal)({ ...state, ...changes })
  const profile = unarmedProfile(character, attack, damage, choices)
  const { threat, criticalFactor, automatic, forceCritical, confirmations } = profile
  const critical = forceCritical || (last?.threat && automatic) || !!choices.confirmed
  const street = choices.street && !streetSpent
  const result = unarmedDamage(profile, critical, street)
  const change = (key, checked) => {
    if (key !== 'street' && key !== 'confirmed') {
      update({ last: null, choices: { ...choices, [key]: checked, confirmed: false } })
    } else update({ choices: { ...choices, [key]: checked } })
  }
  function strike(repeat) {
    const saved = repeat?.cleave != null
    const selected = saved ? repeat : { ...profile.attack, dice: '1d20', label: 'Unarmed attack' }
    onRoll({ ...selected,
      onNatural: (die, failed, total, { unarmed: publish = update } = {}) => {
        const hit = !failed && unarmedHit(die, selected.modifier, saved ? '' : defense, total)
        publish({ cleave: null, defense: saved ? '' : defense, choices: { ...choices, confirmed: false, knockout: choices.knockout && hit !== false },
          last: { attack: selected, hit, threat: hit !== false && die >= threat, checks: 0, success: true } })
      } })
  }
  function confirm() {
    const roll = unarmedConfirmation(character, last.attack)
    onRoll({ ...roll, confirmation: true, dice: '1d20', label: 'Unarmed critical confirmation',
      onNatural: (die, failed, total, { unarmed: publish = update } = {}) => {
        const checks = last.checks + 1
        const hit = !failed && unarmedHit(die, roll.modifier, defense, total)
        const success = hit === false ? false : last.success && hit
        publish({ last: { ...last, checks, success }, choices: { ...choices, confirmed: success && checks === confirmations } })
      } })
  }
  function rollDamage() {
    onRoll({ ...result, strengthDamage: true })
    update({ last: null, cleave: last?.hit !== false ? last?.attack : null, choices: { ...choices, knockout: false, silent: false, confirmed: false, street: false } })
  }
  return <details className="unarmed-strike">
    <summary><span>Unarmed strike · {signedModifier(profile.attack.modifier)} · <DiceText>{formula(result)}</DiceText> {profile.lethal ? 'lethal' : 'nonlethal'}</span></summary>
    <div className="disclosure-body">
      <p>{profile.trained && 'Counts as armed · '}Threat {threat < 20 ? threat + '–20' : '20'} · ×{criticalFactor}
        {automatic ? ' · Threats automatically confirm on a hit' : confirmations === 2 ? ' · Confirm twice' : ''}</p>
      <label>Unarmed target Defense (optional)
        <input type="number" step="1" value={defense} onChange={event => {
          update({ defense: event.target.value, last: null, choices: { ...choices, confirmed: false } })
        }} />
      </label>
      {options.map(([key, label]) => (key === 'lethal' || profile.options[key]) &&
        <div key={key}><label>
          <input type="checkbox" checked={key === 'lethal' ? profile.lethal : key === 'street' ? !!street : !!choices[key]}
            disabled={(key === 'lethal' && forceCritical) || (key === 'street' && streetSpent)}
            onChange={event => change(key, event.target.checked)} /> {label}
        </label>{key === 'street' && (streetSpent ? ' · Used this round' : <DiceText> · +1d4 on this hit</DiceText>)}</div>)}
      {(forceCritical || last) && <div role="status">
        {last?.hit === false ? 'Miss'
          : forceCritical ? 'Knockout Punch · automatic nonlethal critical on a hit'
          : last?.success === false ? 'Confirmation failed · normal damage'
          : last?.threat ? (automatic ? 'Automatic critical on a hit' : critical ? 'Critical confirmed' : 'Threat on a hit · confirm against target Defense')
          : last?.hit && 'Hit'}
      </div>}
      {!forceCritical && !(last?.threat && automatic) && <label>
        <input type="checkbox" checked={!!choices.confirmed}
          onChange={event => change('confirmed', event.target.checked)} /> Confirmed critical
      </label>}
      {onRoll && <div className="quick-attack-actions">
        <button type="button" className="roll-button" aria-label="Roll Unarmed attack"
          disabled={pendingAttack(character) || profile.attack.modifier == null} onClick={strike}>Attack {signedModifier(profile.attack.modifier)}</button>
        <FollowUp onRoll={onRoll} character={character} attack={state.cleave} highest={profile.attack} onStrike={strike} />
        <NervePinch dc={nervePinchDC(character, activeArmor)} last={last} onRoll={onRoll}
          onResolve={() => update({ last: { pinched: true }, cleave: null, choices: { ...choices, knockout: false, confirmed: false, street: false } })} />
        {last?.threat && last.success !== false && !critical && last.checks < confirmations &&
          <button type="button" className="roll-button" aria-label="Roll Unarmed critical confirmation"
            onClick={confirm}>Confirm {last.checks + 1}/{confirmations}</button>}
        <button type="button" className="roll-button" aria-label="Roll Unarmed damage"
          disabled={result.modifier == null || last?.pinched} onClick={rollDamage}>Damage {formula(result)}</button>
      </div>}
    </div>
  </details>
}
