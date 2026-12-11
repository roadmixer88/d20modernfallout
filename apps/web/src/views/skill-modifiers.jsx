import React, { useId, useLayoutEffect, useRef, useState } from 'react'

export function SkillModifiers({ skill, entries, onSave }) {
  const formId = useId()
  const trigger = useRef(null)
  const form = useRef(null)
  const focusTarget = useRef(null)
  const nextRowId = useRef(0)
  const [rows, setRows] = useState(null)
  const [status, setStatus] = useState('')

  useLayoutEffect(() => {
    if (focusTarget.current) {
      document.getElementById(focusTarget.current)?.focus()
      focusTarget.current = null
    }
  }, [rows])

  function newRow(source = '', amount = '') {
    return { id: nextRowId.current++, source, amount: String(amount) }
  }

  function open() {
    const draft = entries.length
      ? entries.map(({ source, amount }) => newRow(source, amount))
      : [newRow()]
    setStatus('')
    focusTarget.current = fieldId(draft[0], 'source')
    setRows(draft)
  }

  function close(message = '') {
    setRows(null)
    setStatus(message)
    trigger.current.focus()
  }

  function fieldId(row, field) {
    return `${formId}-${row.id}-${field}`
  }

  function update(id, changes) {
    setRows(current => current.map(row => row.id === id ? { ...row, ...changes } : row))
  }

  function add() {
    const row = newRow()
    focusTarget.current = fieldId(row, 'source')
    setRows(current => [...current, row])
  }

  function toggleRemoval(row) {
    focusTarget.current = fieldId(row, row.removed ? 'source' : 'undo')
    update(row.id, { removed: !row.removed })
  }

  function save(event) {
    event.preventDefault()
    const checked = rows.map(row => {
      if (row.removed) return row
      const amount = row.amount.trim()
      return {
        ...row,
        sourceError: row.source.trim() ? '' : 'Enter a source.',
        amountError: /^[+-]?\d+$/.test(amount) && Number.isSafeInteger(Number(amount))
          ? '' : 'Enter a signed whole number.',
      }
    })
    const active = checked.filter(row => !row.removed)
    const invalid = active.find(row => row.sourceError || row.amountError)
    if (invalid) {
      focusTarget.current = fieldId(invalid, invalid.sourceError ? 'source' : 'amount')
      setRows(checked)
      return
    }
    close(onSave(active.map(({ source, amount }) => ({ source: source.trim(), amount: Number(amount) }))))
  }

  return (
    <div className="skill-modifiers">
      <button type="button" className="skill-modifiers-trigger" ref={trigger}
        aria-label={`Manage modifiers for ${skill.name}`} aria-expanded={rows !== null}
        aria-controls={rows !== null ? formId : undefined}
        onClick={() => rows === null ? open() : form.current.querySelector('input, button')?.focus()}>
        Manage modifiers
      </button>
      {status && <p className="status" role="status">{status}</p>}
      {rows !== null && (
        <form id={formId} ref={form} className="skill-modifiers-form" aria-label={`Modifiers for ${skill.name}`}
          noValidate onSubmit={save}>
          {rows.map((row, index) => {
            const label = row.source.trim() || `modifier ${index + 1}`
            return (
              <fieldset className="skill-modifier-row" key={row.id}>
                <legend>Modifier {index + 1}</legend>
                {row.removed ? (
                  <div className="links">
                    <span>{label} marked for removal.</span>
                    <button id={fieldId(row, 'undo')} type="button"
                      aria-label={`Undo removal of ${label}, entry ${index + 1}`}
                      onClick={() => toggleRemoval(row)}>Undo removal</button>
                  </div>
                ) : (
                  <>
                    <div className="gear-fields">
                      {['source', 'amount'].map(field => (
                        <div key={field}>
                          <label htmlFor={fieldId(row, field)}>{field === 'source' ? 'Source' : 'Amount'}</label>
                          <input id={fieldId(row, field)} name={field} value={row[field]} required
                            aria-invalid={row[`${field}Error`] ? true : undefined}
                            aria-describedby={row[`${field}Error`] ? fieldId(row, `${field}-error`) : undefined}
                            onChange={event => update(row.id, { [field]: event.target.value, [`${field}Error`]: '' })} />
                          {row[`${field}Error`] && (
                            <p id={fieldId(row, `${field}-error`)} className="status" role="alert">
                              {row[`${field}Error`]}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    <button type="button" aria-label={`Remove ${label}, entry ${index + 1}`}
                      onClick={() => toggleRemoval(row)}>Remove</button>
                  </>
                )}
              </fieldset>
            )
          })}
          <div className="links">
            <button type="button" className="skill-modifiers-add" onClick={add}>Add modifier</button>
            <button type="submit">Save modifiers</button>
            <button type="button" onClick={() => close()}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  )
}
