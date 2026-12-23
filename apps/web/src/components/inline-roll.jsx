import React, { createContext, useContext, useState } from 'react'
import { diceFormula, rollDice } from '../../../../packages/rules/dice.js'

export const SheetRoll = createContext(null)

// Keep a second die term separate, e.g. "1d8 + 1d6", and leave book titles alone.
const formula = /\b(?:\d+d\d+|d(?!20\s+(?:Modern|Future|Past|Apocalypse|Rules|Core|Menace|Cyberscape)\b)\d+)\b(?:[ \t]*[+−-][ \t]*\d+\b(?!\.\d))?/gi

function* formulas(text) {
  for (const match of text.matchAll(formula)) {
    if (diceFormula(match[0])) yield match
  }
}

export function NoteRolls({ text }) {
  const recordRoll = useContext(SheetRoll)
  if (!recordRoll) return null
  const expressions = new Set(Array.from(formulas(text), match => match[0]))
  return expressions.size ? <p>Roll from note · <DiceText>{[...expressions].join(' · ')}</DiceText></p> : null
}

export function DiceText({ children }) {
  const recordRoll = useContext(SheetRoll)
  if (!recordRoll || typeof children !== 'string') return children
  const parts = []
  let start = 0
  for (const match of formulas(children)) {
    const expression = match[0]
    parts.push(children.slice(start, match.index),
      <button key={match.index} type="button" className="inline-roll" aria-label={'Roll ' + expression}
        onClick={() => recordRoll({ label: expression, dice: expression, modifier: 0 })}>{expression}</button>)
    start = match.index + expression.length
  }
  return start ? [...parts, children.slice(start)] : children
}

export function InlineRoll({ expression, purpose, onRoll }) {
  const recordRoll = useContext(SheetRoll)
  const [result, setResult] = useState(null)
  function roll() {
    const total = recordRoll ? recordRoll({ label: purpose + ' · ' + expression, dice: expression, modifier: 0 }) : rollDice(expression).total
    if (onRoll) onRoll(String(total))
    else setResult(total)
  }
  return <>
    <button type="button" className="inline-roll" aria-label={`Roll ${expression} for ${purpose}`} onClick={roll}>{expression}</button>
    {!onRoll && <output>{result !== null && ' → ' + result}</output>}
  </>
}
