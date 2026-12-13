import React, { useId, useState } from 'react'
import { checkModifier, diceFormula } from '../../../../packages/rules/dice.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { manualRollModifiers } from '../../../../packages/rules/conditions.js'
import { Breakdown } from './totals.jsx'
import { Disclosure } from './disclosure.jsx'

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
    ...(minimum != null && roll.total < minimum ? [['Minimum result', minimum, 'minimum']] : []),
  ]
  return (
    <li className="roll-entry">
      <details>
        <summary aria-describedby={description}>
          <span className="roll-result">Result <strong>{entry.result}</strong></span>
          <span className="roll-label">{label}</span>
        </summary>
      </details>
      <div className="roll-breakdown" id={description}>
        <Breakdown rows={breakdown} />
      </div>
    </li>
  )
}

function GeneralRoller({ character, onRoll }) {
  const [expression, setExpression] = useState('1d20')
  const [error, setError] = useState('')
  const hint = useId()

  function submit(event) {
    event.preventDefault()
    if (!diceFormula(expression)) {
      setError('Enter a dice formula such as 1d20 or 2d6+3. Use 1–100 dice.')
      return
    }
    setError('')
    const dice = expression.replace(/\s/g, '').toLowerCase()
    const { sides } = diceFormula(dice)
    const targets = sides === 20 ? ['roll.custom', 'roll.d20'] : ['roll.custom']
    onRoll({ label: dice, dice, ...manualRollModifiers(character, targets) })
  }

  return (
    <form className="general-roller" onSubmit={submit}>
      <label htmlFor={hint + '-dice'}>Dice formula</label>
      <div className="general-roller-controls">
        <input id={hint + '-dice'} value={expression} autoComplete="off" spellCheck={false}
          aria-describedby={hint} aria-invalid={error ? true : undefined}
          onChange={event => { setExpression(event.target.value); setError('') }} />
        <button type="submit" className="roll-button">Roll</button>
      </div>
      <p className="status" id={hint} role={error ? 'alert' : undefined}>{error || 'Example: 2d6+3'}</p>
    </form>
  )
}

export function RollHistory({ character = {}, entries, onRoll }) {
  const latest = entries[0]
  const [expanded, setExpanded] = useState(() => !globalThis.matchMedia?.('(max-width: 54rem)').matches)
  const body = useId()
  return (
    <aside className={`panel roll-history${expanded ? '' : ' roll-history-collapsed'}`} aria-labelledby="roll-history-heading">
      <div className="roll-history-header">
        <h2 id="roll-history-heading">Roll history</h2>
        <button type="button" aria-controls={body} aria-expanded={expanded}
          aria-label={expanded ? 'Collapse roll history' : 'Expand roll history'}
          title={expanded ? 'Collapse roll history' : 'Expand roll history'}
          onClick={() => setExpanded(value => !value)}>
          <span aria-hidden="true">{expanded ? '−' : '+'}</span>
        </button>
      </div>
      <div id={body} hidden={!expanded}>
        {onRoll && (
          <Disclosure label="Custom roll">
            <GeneralRoller character={character} onRoll={onRoll} />
          </Disclosure>
        )}
        {latest ? (
          <ol className="roll-list">
            {entries.map(entry => <RollEntry key={entry.id} entry={entry} />)}
          </ol>
        ) : <p className="roll-empty">No rolls yet.</p>}
      </div>
      {!expanded && latest && <p className="roll-latest" aria-hidden="true" title={latest.label}>
        <span>{latest.label}</span> <strong>{latest.result}</strong>
      </p>}
      <p className="sr-only" role="status">
        {latest && `Roll ${entries.length}, result ${latest.result}, ${latest.label}.`}
      </p>
    </aside>
  )
}
