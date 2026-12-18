import React, { useState } from 'react'
import { actions } from '../../../../packages/compendium/combat-actions.js'

const notes = {
  'Attack (melee)': 'Normally within 5 feet. Multiple attacks generally need a full attack. Fighting defensively gives −4 attack and +2 dodge for the round (+3 at 5 Tumble ranks).',
  'Attack (unarmed)': 'Only the armed target can respond before the strike. Check whether you count as armed. Default damage is nonlethal and the attack counts as light for two-weapon fighting.',
  'Attack an object': 'Only if held, carried or worn by a creature.',
  'Draw a weapon': 'At BAB +1 or higher, draw during a regular move. Two-Weapon Fighting lets you draw two light or one-handed weapons together.',
  'Ready (triggers an attack action)': 'Declare an attack or move and its trigger. The chosen action may provoke when taken.',
  'Use a feat': 'Check the individual feat.',
  'Full attack': 'Make multiple attacks. A 5-foot step is possible if you make no other movement and the action permits it.',
  'Total defense': 'Only movement is allowed afterward. Movement can still provoke.',
  Withdraw: 'Move up to double speed. Check later threatened squares separately.',
}
const replaceAttack = ['Disarm', 'Grapple', 'Trip an opponent']

export function ActionReference() {
  const [selection, select] = useState(0)
  const [type, name, printed] = actions[selection]
  const standing = name.startsWith('Stand up')
  return <details className="action-reference">
    <summary>Turn actions and provocation</summary>
    <p>Normal turn · attack and move in either order, two moves or one full-round action.
      The GM limits free actions. Reactions such as a triggered Spot check use no action.</p>
    <div className="gear-fields"><label>Look up an action
      <select value={selection} onChange={event => select(Number(event.target.value))}>
        {actions.map(([kind, label], index) => <option key={label} value={index}>{kind} · {label}</option>)}
      </select>
    </label></div>
    <p role="status">Action cost · {type} · Provokes · {standing ? 'Only from prone (CORE-20)' : printed}
      {' '}{notes[name]}{replaceAttack.includes(name) && 'Replaces a melee attack, including in a charge, full attack or attack of opportunity where applicable.'}</p>
    <p>Check leaving threatened squares separately. A single 5-foot step is exempt.
      Confirm reach and exceptions with the GM before resolving an opportunity attack.</p>
    <small><a href="/compendium/guide-combat.html#table-5-2--actions-in-combat" target="_blank" rel="noreferrer">Core pp. 135–140 · Table 5-2</a></small>
  </details>
}
