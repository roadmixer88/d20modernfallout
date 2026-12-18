import React, { useState } from 'react'
import { attackCheck } from './attack-profiles.jsx'
import { pendingAttack } from '../../../../packages/rules/injury-recovery.js'
import { combatActionBlock } from '../../../../packages/rules/total-defense.js'
import { carrying } from '../../../../packages/rules/carrying.js'
import { weaponRestriction, objectSizes } from '../../../../packages/rules/weapon-restrictions.js'
import { burstSquare, throwPlan, landingDie, landingOffset } from '../../../../packages/rules/thrown-explosive.js'

function location(sides, roll) {
  const { east, north } = landingOffset(sides, roll)
  if (sides === 4) return ['Northeast', 'Southeast', 'Southwest', 'Northwest'][roll - 1] + ' corner of the target square'
  return Math.abs(east) + ' ft ' + (east > 0 ? 'east' : 'west') + ' and ' +
    Math.abs(north) + ' ft ' + (north > 0 ? 'north' : 'south') + ' of the target square’s center'
}

export function ThrownExplosive({ character, species, activeArmor, onRoll, onCombatChange, history = [], latestRoll }) {
  const [base, setBase] = useState('')
  const [distance, setDistance] = useState('')
  const [size, setSize] = useState('')
  const choices = character.combatChoices ?? {}
  // AP adjustments preserve this attack's targets array. A later roll closes
  // the adjustment window but must not erase the throw or replace its total.
  const pending = choices.throwCheck
  const entry = pending && history.find(row => row.targets === pending.targets)
  const plan = throwPlan(character, Number(base), distance === '' ? NaN : Number(distance))
  const attack = attackCheck(character, species, activeArmor, 'Ranged')
  const blocked = (choices.prone && 'Cannot throw while prone.') || weaponRestriction(species, { attackType: 'Ranged', size }) ||
    combatActionBlock(character) || (pendingAttack(character) && 'Finish the current disabled attack first.') ||
    (carrying(character, activeArmor).overloaded && 'Overloaded. Store or drop gear before throwing.')
  function land(sides, near = false) {
    const roll = onRoll({ label: 'Explosive landing', dice: '1d' + sides, modifier: 0, targets: [], attackAction: near })
    if (roll != null) onCombatChange({ ...choices, last: null, throwCheck: null, landing: location(sides, roll) })
  }
  function start() {
    if (plan.near) return land(4, true)
    const modifier = attack.modifier + plan.rows.reduce((sum, [, value]) => sum + value, 0)
    const total = onRoll({ ...attack, modifier, rows: [...attack.rows, ...plan.rows],
      dice: '1d20', label: 'Thrown explosive vs Defense 10' })
    if (total != null) onCombatChange({ ...choices, last: null, landing: null,
      throwCheck: { distance, scatter: plan.scatter, targets: attack.targets } })
  }
  return <details className="thrown-explosive">
    <summary>Thrown explosive</summary>
    <div className="ability-form">
      <p>Attack action targeting a 5-foot square. Spend one explosive in Gear. For a prototype, use its Gear action once. Resolve the burst and saves separately.</p>
      {entry ? <>
        <p role="status">{pending.distance} ft · Ranged {entry.result} vs Defense 10.
          {entry === latestRoll && !entry.resolved && ' Apply any action point now.'} Resolve landing before ending your turn or reloading.</p>
        <button type="button" disabled={!onRoll} onClick={() => land(landingDie(pending.scatter, entry))}>Roll landing</button>
      </> : <>
        {species?.weaponsAllowed?.minimumRangedSize && <label>Explosive size<select value={size} onChange={e => setSize(e.target.value)}>
          <option value="">Choose size</option>{objectSizes.map(value => <option key={value}>{value}</option>)}
        </select></label>}
        <label>Printed increment (ft)<input type="number" min="1" value={base} onChange={e => setBase(e.target.value)} /></label>
        <label>Throw distance (ft)<input type="number" min="0" value={distance} onChange={e => setDistance(e.target.value)} /></label>
        {plan && <span>Effective increment {plan.increment} ft · {plan.beyond ? 'Beyond five increments' :
          plan.near ? 'No attack roll' : 'Defense 10 · ' + plan.rows.map(([name, n]) => name + ' ' + n).join(' · ')}</span>}
        {blocked && <p>{blocked}</p>}
        <button type="button" disabled={!onRoll || !!blocked || !plan || plan.beyond || (!plan.near && attack.modifier == null)}
          onClick={start}>{plan?.near ? 'Throw and roll corner' : 'Roll explosive attack'}</button>
        {choices.landing && <p role="status">Last landing · {choices.landing}</p>}
      </>}
      <BurstSquare />
      <small><a href="/compendium/guide-combat.html#helping-allies-and-attacking-an-area" target="_blank" rel="noreferrer">Core pp. 149–150</a></small>
    </div>
  </details>
}

function BurstSquare() {
  const [radius, setRadius] = useState('')
  const [across, setAcross] = useState('1')
  const [along, setAlong] = useState('1')
  const check = burstSquare(Number(radius), Number(across), Number(along))
  return <details className="burst-square">
    <summary>Check a square against a burst</summary>
    <p>From the final landing corner, count rows and columns in any direction.
      The four touching squares are each column 1, row 1. Check each occupied square separately.</p>
    <div className="gear-fields">
      <label>Burst radius (ft)<input type="number" min="1" value={radius} onChange={e => setRadius(e.target.value)} /></label>
      <label>Column<input type="number" min="1" value={across} onChange={e => setAcross(e.target.value)} /></label>
      <label>Row<input type="number" min="1" value={along} onChange={e => setAlong(e.target.value)} /></label>
    </div>
    <p role="status">{check ? 'Far corner ' + check.distance + ' ft · ' +
      (check.inside ? 'Inside burst' : 'Outside burst') : 'Enter positive whole feet and square counts.'}</p>
    <p>Planted bursts use their placement without an attack roll. Apply the listed save and immunities per target.
      Splash weapons use a ranged touch attack for direct damage and splash others within 5 ft.
      On a miss or a square target, use splash only around the landing point.</p>
    <small>Core pp. 106, 149–150 · Preview only</small>
  </details>
}
