import React, { useState } from 'react'
import { Breakdown } from '../components/totals.jsx'
import { Disclosure } from '../components/disclosure.jsx'
import { defenseTotal } from '../defense.js'
import { defensePositions, defenseSituation } from '../../../../packages/rules/defense.js'
import { featCount } from '../../../../packages/rules/passives.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import './defense-context.css'

export function DefenseContext({ character, activeArmor, expertise = 0, context, onChange }) {
  const [local, setLocal] = useState({})
  const stat = character.play?.find(([name]) => name === 'Defense')
  if (stat?.[1] == null) return null
  const values = context ?? local
  const options = { ...values, expertise }
  const { losesDex, retained, fortune, attack } = defenseSituation(character, options)
  const [, total, rows] = defenseTotal(character, stat, activeArmor, options)
  const change = onChange ?? setLocal
  const set = (key, value) => change({ ...values, [key]: value, ...(['engaged', 'ranged'].includes(key) && { clearShot: false }) })
  const has = name => featCount(character, name) > 0
  const toggle = (key, label, disabled = false) => (
    <label><input type="checkbox" checked={!!values[key]} disabled={disabled}
      onChange={event => set(key, event.target.checked)} />{label}</label>
  )
  const type = values.ranged ? 'ranged' : 'melee'
  const incoming = attack.reduce((sum, [, n]) => sum + n, 0)
  return <Disclosure label={'Defense vs. ' + type + (values.touch ? ' touch' : '')} summary={total}>
    <div className="defense-context">
      <label>Incoming attack
        <select value={type} onChange={event => set('ranged', event.target.value === 'ranged')}>
          <option value="melee">Melee</option><option value="ranged">Ranged</option>
        </select>
      </label>
      <label>Defender position
        <select value={values.position ?? ''} onChange={event => set('position', event.target.value)}>
          <option value="">Normal</option>
          {defensePositions.map(position => <option key={position}>{position}</option>)}
        </select>
      </label>
      {values.position === 'Helpless' && values.ranged &&
        toggle('fullRoundDistance', 'Nonadjacent attacker uses a full round')}
      {toggle('touch', 'Touch attack')}
      {toggle('flatFooted', 'Flat-footed')}
      {toggle('hidden', 'Hidden attacker')}
      {toggle('invisible', 'Invisible attacker (+2 to enemy attack)')}
      {values.invisible && <p>Confirm the attacker remains unseen after applying special senses.</p>}
      {!values.ranged && toggle('flanked', 'Enemies flank me')}
      {values.ranged && toggle('engaged', 'Another enemy fires into my melee')}
      {values.ranged && values.engaged && toggle('clearShot', 'Target part at least 10 ft from nearest ally of attacker')}
      {values.ranged && values.engaged && toggle('precise', 'Attacker has Precise Shot')}
      {has('Dodge') && toggle('dodge', 'My designated Dodge opponent', losesDex || fortune)}
      {has('Vehicle Dodge') && toggle('vehicle', 'Driving against my Vehicle Dodge target', losesDex)}
      {has('Mobility') && !values.ranged && toggle('moving', 'Opportunity attack for leaving a threatened square', losesDex)}
      {has('Unbalance Opponent') && toggle('unbalance', 'My Unbalance Opponent target within one size category')}
      {has('Unbalance Opponent') && values.unbalance && <label>Strength included in enemy attack
        <input type="number" step="1" value={values.strength ?? ''} onChange={event => set('strength', event.target.value)} />
      </label>}
    </div>
    {['Prone', 'Sitting or kneeling'].includes(values.position) && <p>
      Standing takes a move action and {values.position === 'Prone' ? 'provokes an attack of opportunity.' : 'does not provoke.'}
      {has('Flexible') && ' Flexible allows standing and moving up to 10 feet in that action, subject to speed and normal provocation.'}
    </p>}
    {values.position === 'Helpless' && <p>Helpless Defense is 5 plus size. Use for paralyzed, sleeping or bound defenders. Confirm helplessness separately from surprise.</p>}
    {losesDex && <p>Dexterity and dodge bonuses are unavailable.</p>}
    {retained && <p>Uncanny Dodge retains Dexterity and dodge bonuses.</p>}
    {fortune && has('Dodge') && <p>Fortune’s Favor replaces Dodge while active.</p>}
    {values.vehicle && has('Vehicle Dodge') && !losesDex && <p>Vehicle Dodge also grants the vehicle and other occupants +1 against this source.</p>}
    {values.unbalance && has('Unbalance Opponent') && <p>Keep Strength penalties and damage unchanged.</p>}
    <p role="status">Defense {total}{attack.length > 0 && ' · Enemy attack ' + signedModifier(incoming)}</p>
    {attack.length > 0 && <p>{attack.map(([source, n]) => source + ' ' + signedModifier(n)).join(' · ')}</p>}
    <Breakdown rows={rows} source="Core PDF pp. 24, 82–83, 87, 89–90, 133, 145, 177 · Fallout PDF p. 46" />
    <button type="button" onClick={() => change({})}>Reset incoming attack</button>
  </Disclosure>
}
