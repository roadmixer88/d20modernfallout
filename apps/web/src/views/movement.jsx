import React, { useState } from 'react'
import { gridDistance, movementPlan } from '../../../../packages/rules/movement.js'

export function Movement({ character, activeArmor }) {
  const [dark, setDark] = useState(false)
  const [elapsed, setElapsed] = useState('0')
  const rounds = elapsed === '' ? NaN : Number(elapsed)
  const plan = movementPlan(character, activeArmor, dark, rounds)
  return <details className="movement-plan">
    <summary>Movement and withdrawal</summary>
    <p>Preview on foot. Confirm terrain, grid distances and available actions with the GM.</p>
    {plan.load?.unknown > 0 && <p>Weight is incomplete. Confirm load limits.</p>}
    {plan.disabled && <p>Disabled · only one attack or move action. No full-round actions.</p>}
    {plan.fatigued && <p>Fatigue or exhaustion prevents running and charging. Follow the condition’s recovery timing.</p>}
    {plan.speed == null ? <p>Confirm speed and load manually.</p>
      : !plan.speed ? <p>No movement available.</p>
      : plan.load.overloaded ? <p>Overloaded. {plan.disabled ? 'Shed weight before moving.' : 'Stagger only · ' + plan.speed + ' ft as a full-round action.'}</p>
      : <>
        <label><input type="checkbox" checked={dark} onChange={event => setDark(event.target.checked)} /> Darkness or unable to see</label>
        <div role="status">
          <p>Move {plan.move} ft · Normal climb or swim {plan.quarter} ft</p>
          {!plan.disabled && <p>Two moves {plan.double} ft · Withdraw up to {plan.double} ft. Only leaving the starting square is exempt from provocation. No movement mode requiring a skill check.</p>}
          {plan.run != null && <p>Run straight up to {plan.run} ft. Select Running in Defense to lose positive Dexterity and gain +2 against ranged attacks.</p>}
        </div>
        <p>Crawl up to 5 ft. If you move no distance, even when standing up, you may take a 5-foot step unless forbidden.</p>
        <p>Pass allies and nonresisting creatures freely. Check overrun, trained Tumble or a difference of at least three size categories for resisting creatures.</p>
        {!plan.disabled && <p>Running and withdrawing take a full round without an extra 5-foot step.</p>}
        {plan.run != null && <>
          {plan.featLimit != null && <p>Heavy load gives the limit above. Run feat limit before the heavy load restriction is {plan.featLimit} ft. Confirm the interaction with the GM.</p>}
          <div className="gear-fields"><label>Rounds already run
            <input name="elapsedRun" type="number" min="0" value={elapsed} onChange={event => setElapsed(event.target.value)} />
          </label></div>
          <p role="status">{!Number.isSafeInteger(plan.con) || plan.con < 1 ? 'Confirm Constitution with the GM.'
            : plan.check ? 'Next round · Constitution DC ' + plan.check + '. Failure stops the run.'
            : Number.isSafeInteger(rounds) && rounds >= 0 && rounds < plan.con ? 'Rounds before checks · ' + (plan.con - rounds)
            : 'Enter a valid whole round count.'}</p>
        </>}
        <p>After reaching your running limit, rest 10 rounds. Ordinary movement is allowed.</p>
      </>}
    <Grid plan={plan} />
    <p>Keep initiative during immediate pursuit. Record who escaped and switch to chase or travel rules when appropriate.
      Track reinforcement source, alarm and arrival separately. Roll initiative on entry, with Bruisers last.</p>
    <small>Core pp. 81, 87, 122, 134–135, 138–139, 141–144 · Fallout p. 15</small>
  </details>
}

function Grid({ plan }) {
  const [straight, setStraight] = useState('0')
  const [diagonal, setDiagonal] = useState('0')
  const [limited, setLimited] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const distance = gridDistance(Number(straight || NaN), Number(diagonal || NaN))
  const limit = limited ? plan.move : plan.double
  const charge = limit != null && !plan.fatigued && !plan.disabled
  return <details className="grid-distance">
    <summary>Grid distance and charge</summary>
    <p>Enter the steps along the route or to measure range. Each square is 5 feet. Diagonals alternate 5 and 10 feet.</p>
    <div className="gear-fields">
      <label>Straight steps<input type="number" min="0" value={straight} onChange={e => setStraight(e.target.value)} /></label>
      <label>Diagonal steps<input type="number" min="0" value={diagonal} onChange={e => setDiagonal(e.target.value)} /></label>
    </div>
    {charge && <>
      <label><input type="checkbox" checked={limited} onChange={e => setLimited(e.target.checked)} /> Limited to one attack action, including surprise</label>
      <label><input type="checkbox" checked={blocked} onChange={e => setBlocked(e.target.checked)} /> Obstacle or detour</label>
      <p>Measure to striking range. Charge directly from 10 to {limit} ft. Apply +2 to one melee attack and −2 Defense until the next turn manually. No extra 5-foot step.</p>
    </>}
    <p role="status">{distance == null ? 'Enter nonnegative whole steps.' : distance + ' ft'}
      {charge && distance != null && (blocked || distance < 10 || distance > limit
        ? ' · Cannot charge along this route.' : ' · Within charge distance. Confirm reach and path.')}</p>
  </details>
}
