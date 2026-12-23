import { DiceText } from './inline-roll.jsx'
import React from 'react'

export function Disclosure({ label, children, id, summary, actions }) {
  const details = (
    <details id={id}>
      <summary><span><DiceText>{label}</DiceText></span>{summary != null && <strong><DiceText>{summary}</DiceText></strong>}</summary>
      <div className="disclosure-body">
        {children}
      </div>
    </details>
  )
  return actions ? (
    <div className="with-roll-actions">
      {details}
      <div className="roll-actions">{actions}</div>
    </div>
  ) : details
}
