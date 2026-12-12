import React, { useId } from 'react'
import { checkModifier, diceFormula } from '../../../../packages/rules/dice.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { Breakdown } from './totals.jsx'

export function RollButton({ onRoll, label, dice = '1d20', modifier = 0, rows = [], minimum, children = 'Roll' }) {
  if (!onRoll) return null
  const available = diceFormula(dice) && checkModifier(modifier) !== null
  return (
    <button className="roll-button" type="button" aria-label={`Roll ${label}`} disabled={!available}
      onClick={() => onRoll({ label, dice, modifier, rows, minimum })}>
      {children}
    </button>
  )
}

function RollEntry({ entry }) {
  const { label, roll, rows, minimum } = entry
  const description = useId()
  const breakdown = [
    [`${roll.count}d${roll.sides}`, roll.dice.join(' + '), 'dice'],
    ...(roll.adjustment ? [['Formula modifier', signedModifier(roll.adjustment), 'formula']] : []),
    ...(rows.length ? rows.map(([name, value], index) => [
      name, typeof value === 'number' ? signedModifier(value) : value, `modifier-${index}`,
    ]) : roll.bonus ? [['Modifier', signedModifier(roll.bonus), 'modifier']] : []),
    ...(minimum != null && roll.total < minimum ? [['Minimum damage', minimum, 'minimum']] : []),
  ]
  return (
    <li className="roll-entry">
      <details>
        <summary aria-describedby={description}>
          <span>{label}</span><strong>{entry.result}</strong>
        </summary>
      </details>
      <div className="roll-breakdown" id={description}>
        <Breakdown rows={breakdown} />
      </div>
    </li>
  )
}

export function RollHistory({ entries }) {
  const latest = entries[0]
  return (
    <aside className="panel roll-history" aria-labelledby="roll-history-heading">
      <h2 id="roll-history-heading">Roll history</h2>
      {latest ? (
        <ol className="roll-list">
          {entries.map(entry => <RollEntry key={entry.id} entry={entry} />)}
        </ol>
      ) : <p>No rolls yet.</p>}
      <p className="sr-only" role="status">
        {latest && `Roll ${entries.length}, ${latest.label}, result ${latest.result}.`}
      </p>
    </aside>
  )
}
