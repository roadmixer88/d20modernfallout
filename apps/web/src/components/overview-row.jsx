import React, { useId, useState } from 'react'
import { Breakdown } from './totals.jsx'

export function OverviewRow({ stat, children, actions, secondaryActions }) {
  const [label, value, rows] = stat
  const [expanded, setExpanded] = useState(false)
  const body = useId()
  const hasDetails = rows != null || children != null
  const summary = <><span>{label}</span><strong>{value ?? 'Not recorded'}</strong></>

  return (
    <div className="overview-row">
      {hasDetails ? (
        <button type="button" className="overview-row-summary" aria-expanded={expanded} aria-controls={body}
          onClick={() => setExpanded(open => !open)}>
          <span className="overview-row-indicator" aria-hidden="true">{expanded ? '−' : '+'}</span>
          {summary}
        </button>
      ) : <div className="overview-row-summary overview-row-static">{summary}</div>}
      {actions && <div className="overview-row-actions">{actions}</div>}
      {secondaryActions && <div className="overview-row-secondary">{secondaryActions}</div>}
      {hasDetails && <div className="overview-row-detail" id={body} hidden={!expanded}>
        {rows && <Breakdown rows={rows} />}
        {children}
      </div>}
    </div>
  )
}
