import React from 'react'

export function Disclosure({ label, children, id, summary }) {
  function close(event) {
    const details = event.currentTarget.closest('details')
    details.open = false
    details.querySelector('summary').focus()
  }

  return (
    <details id={id}>
      <summary><span>{label}</span>{summary != null && <strong>{summary}</strong>}</summary>
      <div className="disclosure-body">
        {children}
        <button type="button" onClick={close}>Back to {label}</button>
      </div>
    </details>
  )
}
