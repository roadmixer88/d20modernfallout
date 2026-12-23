import { DiceText } from './inline-roll.jsx'
import React, { memo, useId, useState } from 'react'
import { plasmaDamage } from '../../../../packages/rules/future-shot.js'
import { Concussion } from '../views/concussion.jsx'
import { rodDamage } from '../../../../packages/rules/concussion.js'
import { jinxedFailure } from '../../../../packages/rules/jinxed.js'
import { specialRollOptions } from '../../../../packages/rules/special-rolls.js'
import { checkModifier, diceFormula } from '../../../../packages/rules/dice.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { manualRollModifiers } from '../../../../packages/rules/conditions.js'
import { Breakdown } from './totals.jsx'
import { Disclosure } from './disclosure.jsx'

export function RollButton({ onRoll, label, dice = '1d20', modifier = 0, rows = [], minimum, targets, mutationUse, children = 'Roll' }) {
  if (!onRoll) return null
  const available = diceFormula(dice) && checkModifier(modifier) !== null
  return (
    <button className="roll-button" type="button" aria-label={`Roll ${label}`} disabled={!available}
      onClick={() => onRoll({ label, dice, modifier, rows, minimum, ...(targets && { targets }), ...(mutationUse && { mutationUse }) })}>
      {children}
    </button>
  )
}

function RollActions({ entry, character, roster, onModify, message }) {
  const options = specialRollOptions(character, roster, entry)
  if (!options.length && !message) return null
  return <div className="roll-actions">
    {options.map(option => <div key={option.id}>
      <button type="button" disabled={!!option.disabled} title={option.source}
        onClick={() => onModify(option.id)}>{option.name}</button>
      <small><DiceText>{option.disabled || option.description}</DiceText></small>
    </div>)}
    <div aria-live="polite">{message}</div>
  </div>
}

function rollLabel(entry) {
  return jinxedFailure(entry.exposed, entry.roll.dice[0]) ? 'Jinxed · automatic failure · ' + entry.label : entry.label
}

const RollEntry = memo(function RollEntry({ entry, drafts, children }) {
  const { roll, rows, minimum } = entry
  const split = entry.plasma && plasmaDamage(entry.result)
  const rod = entry.gravityModel === 'Concussion rod' && rodDamage(entry.result)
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
          <span className="roll-label"><DiceText>{rollLabel(entry)}</DiceText></span>
        </summary>
      </details>
      <div className="roll-breakdown" id={description}>
        <Breakdown rows={breakdown} />
        {split && <small>Plasma-coated · {split.ballistic} ballistic + {split.fire} fire before resistance</small>}
        {entry.gravityModel === 'Concussion rifle' && <Concussion key={entry.result} total={entry.result} entry={entry} drafts={drafts} />}
        {rod && <small>Concussion rod · {rod.bludgeoning} bludgeoning + {rod.concussion} concussion before resistance</small>}
        {entry.knockdown && <small>Knockdown · Target rolls Fortitude vs damage dealt (DC {entry.result} before reductions) or falls prone.</small>}
      </div>
      {children}
    </li>
  )
})

const pageSize = 25

function RollPages({ entries, drafts, children }) {
  const [selection, setSelection] = useState(null)
  const latest = entries[0].id
  const start = selection?.latest === latest ? selection.start : 0
  return <>
    {entries.length > pageSize && (
      <select className="roll-pages" aria-label="Roll history page, newest first" value={start}
        onChange={event => setSelection({ latest, start: Number(event.target.value) })}>
        {Array.from({ length: Math.ceil(entries.length / pageSize) }, (_, page) => {
          const offset = page * pageSize
          const end = Math.min(offset + pageSize, entries.length)
          return <option key={offset} value={offset}>
            {page ? `Rolls ${entries.length - offset}–${entries.length - end + 1}` : `Newest ${end}`} of {entries.length}
          </option>
        })}
      </select>
    )}
    <ol key={start} className="roll-list" start={start + 1}>
      {entries.slice(start, start + pageSize).map(entry => (
        <RollEntry drafts={drafts} key={entry.id} entry={entry}>{entry === entries[0] && children}</RollEntry>
      ))}
    </ol>
  </>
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
      <p className="status" id={hint} role={error ? 'alert' : undefined}>{error || <>Example: <DiceText>2d6+3</DiceText></>}</p>
    </form>
  )
}

export function RollHistory({ character = {}, entries, onRoll, roster = [], onModify, view, onCycle }) {
  const latest = entries[0]
  // Save feedback belongs to the roll, even while its page is unmounted.
  const [feedback, setFeedback] = useState(null)
  const [drafts] = useState(() => new WeakMap())
  const expanded = view !== 'collapsed'
  const sizeLabel = {
    collapsed: 'Expand roll history',
    expanded: 'Show full-size roll history',
    full: 'Collapse roll history',
  }[view]
  const hasOptions = !expanded && onModify && latest && specialRollOptions(character, roster, latest).some(option => !option.disabled)
  const body = useId()
  return (
    <aside className={`panel roll-history${expanded ? '' : ' roll-history-collapsed'}`} aria-labelledby="roll-history-heading">
      <div className="roll-history-header">
        <h2 id="roll-history-heading" className={expanded ? undefined : 'sr-only'}>Roll history</h2>
        <button type="button" className="roll-size" aria-controls={body} aria-expanded={expanded}
          aria-label={sizeLabel} title={sizeLabel} onClick={onCycle}>
          {view === 'expanded' ? (
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6" />
            </svg>
          ) : <span aria-hidden="true">{expanded ? '−' : 'Rolls +'}</span>}
        </button>
      </div>
      <div id={body} hidden={!expanded}>
        {onRoll && (
          <Disclosure label="Custom roll">
            <GeneralRoller character={character} onRoll={onRoll} />
          </Disclosure>
        )}
        {expanded && (latest ? (
          <RollPages drafts={drafts} key={character.id} entries={entries}>
            {onModify && <RollActions entry={latest} character={character} roster={roster}
              message={feedback && feedback.id === latest.id ? feedback.message : ''}
              onModify={option => setFeedback({ id: latest.id, message: onModify(option) })} />}
          </RollPages>
        ) : <p className="roll-empty">No rolls yet.</p>)}
      </div>
      {!expanded && latest && <p className="roll-latest" title={rollLabel(latest)}>
        <span><DiceText>{rollLabel(latest)}</DiceText></span> <strong>{latest.result}</strong>
      </p>}
      <p className="sr-only" role="status">
        {latest && `Roll ${entries.length}, result ${latest.result}, ${rollLabel(latest)}.`}
        {hasOptions && ' Expand roll history for available actions.'}
      </p>
    </aside>
  )
}
