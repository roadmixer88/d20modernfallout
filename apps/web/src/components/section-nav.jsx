import React from 'react'
import { sections } from '../sample.js'

export function SectionNav({ active, onNavigate }) {
  return (
    <nav className="section-nav" aria-label="Character sheet sections">
      <div className="tabs">
        {Object.entries(sections).map(([key, label]) => (
          <button key={key} type="button" aria-current={key === active ? 'page' : undefined}
            onClick={() => onNavigate(key)}>{label}</button>
        ))}
      </div>
      <div className="switcher">
        <label htmlFor="section">Section</label>
        <select id="section" value={active} onChange={event => onNavigate(event.target.value, 'section')}>
          {!active && <option value="" disabled>Roll history</option>}
          {Object.entries(sections).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
    </nav>
  )
}
