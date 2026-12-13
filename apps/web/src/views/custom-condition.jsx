import React, { useId, useLayoutEffect, useRef, useState } from 'react'
import { OptionDialog } from '../components/option-dialog.jsx'
import './custom-condition.css'

function ConditionEditor({ condition, targets, onSave, onClose }) {
  const formId = useId()
  const form = useRef(null)
  const [rows, setRows] = useState(() => (condition?.effects ?? []).map((effect, id) => ({ ...effect, id })))
  const nextId = useRef(rows.length)
  const [error, setError] = useState(null)
  const focus = useRef('name')
  const groups = Object.groupBy(targets, entry => entry.group)

  useLayoutEffect(() => {
    if (focus.current) {
      form.current.elements.namedItem(focus.current)?.focus()
      focus.current = null
    }
  }, [rows, error])

  function add() {
    const id = nextId.current++
    focus.current = `${formId}-target-${id}`
    setRows([...rows, { id }])
    setError(null)
  }

  function remove(index) {
    const neighbor = rows[index + 1] ?? rows[index - 1]
    focus.current = neighbor ? `${formId}-target-${neighbor.id}` : 'addModifier'
    setRows(rows.filter((_, i) => i !== index))
    setError(null)
  }

  function invalid(field, message) {
    focus.current = field
    setError({ field, message })
  }

  function save(event, finish) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = data.get('name').trim()
    if (!name) return invalid('name', 'Enter a condition name.')
    const selected = data.getAll('target')
    const amounts = data.getAll('amount')
    const effects = []
    for (const [index, row] of rows.entries()) {
      const target = selected[index]
      if (!targets.some(entry => entry.target === target)) {
        return invalid(`${formId}-target-${row.id}`, 'Choose a stat or roll.')
      }
      if (effects.some(effect => effect.target === target)) {
        return invalid(`${formId}-target-${row.id}`, 'Combine modifiers for the same stat or roll into one amount.')
      }
      const amount = amounts[index].trim().replace(/^−/, '-')
      const value = Number(amount)
      if (!/^[+-]?\d+$/.test(amount) || !Number.isSafeInteger(value) || value === 0) {
        return invalid(`${formId}-amount-${row.id}`, 'Enter a nonzero whole number, such as −2 or +1.')
      }
      effects.push({ op: 'add', target, value })
    }
    const draft = { name, description: data.get('description').trim(), effects }
    if (!condition) draft.active = data.has('active')
    const result = onSave(draft)
    if (result.ok) finish()
    else invalid(null, result.message || 'Could not save this condition.')
  }

  function validation(field) {
    return error?.field === field ? { 'aria-invalid': true, 'aria-describedby': `${formId}-error` } : {}
  }

  return <OptionDialog title={condition ? 'Edit condition' : 'Add condition'} onFinish={onClose}>
    {finish => <>
      <form className="custom-condition" id={formId} ref={form} noValidate
        onChange={() => setError(null)} onSubmit={event => save(event, finish)}>
        <label>Condition name
          <input name="name" required defaultValue={condition?.name} placeholder="Heavy fog" {...validation('name')} />
        </label>
        <label>Description (optional)
          <textarea name="description" rows="3" defaultValue={condition?.description}
            placeholder="Describe the effect and when it ends." />
        </label>
        {!condition && <label className="condition-apply">
          <input type="checkbox" name="active" defaultChecked /> Apply now
        </label>}
        <p className="status">Save a note or add modifiers. Matching modifiers add together while the condition is on.
          {' '}You can switch it on or off from Overview.</p>
        {rows.map(({ id, target, value }, index) => (
          <fieldset key={id}>
            <legend>Modifier {index + 1}</legend>
            <div className="condition-modifier">
              <label>Stat or roll
                <select name="target" id={`${formId}-target-${id}`} defaultValue={target ?? ''} required
                  {...validation(`${formId}-target-${id}`)}>
                  <option value="">Choose a target</option>
                  {Object.entries(groups).map(([group, entries]) => (
                    <optgroup key={group} label={group}>
                      {entries.map(entry => <option key={entry.target} value={entry.target}>{entry.label}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label>Amount
                <input name="amount" id={`${formId}-amount-${id}`} defaultValue={value} required
                  placeholder="−2 or +1" {...validation(`${formId}-amount-${id}`)} />
              </label>
              <button type="button" aria-label={`Remove modifier ${index + 1}`} onClick={() => remove(index)}>Remove</button>
            </div>
          </fieldset>
        ))}
        <button type="button" name="addModifier" onClick={add}>Add modifier</button>
      </form>
      <div className="condition-editor-actions">
        {error && <p id={`${formId}-error`} role="alert">{error.message}</p>}
        <button type="submit" form={formId}>Save condition</button>
      </div>
    </>}
  </OptionDialog>
}

export function CustomCondition({ condition, targets, onSave, suffix = '' }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  return <>
    <button type="button" ref={trigger} aria-haspopup="dialog" onClick={() => setOpen(true)}
      aria-label={condition ? `Edit ${condition.name}${suffix}` : 'Add condition'}>
      {condition ? 'Edit' : '+ Add condition'}
    </button>
    {open && <ConditionEditor condition={condition} targets={targets} onSave={onSave}
      onClose={() => { setOpen(false); trigger.current?.focus() }} />}
  </>
}

export function DeleteCondition({ name, onDelete }) {
  const [open, setOpen] = useState(false)
  return <>
    <button type="button" className="text-button" aria-haspopup="dialog"
      aria-label={'Delete ' + name} onClick={() => setOpen(true)}>Delete</button>
    {open && <OptionDialog title="Delete saved condition?" onFinish={confirmed => {
      setOpen(false)
      if (confirmed) onDelete()
    }}>
      {finish => <div className="condition-delete">
        <p>Delete <strong>{name}</strong> and its modifiers from this character? Switch it off instead to keep it for later.</p>
        <button type="button" aria-label={'Confirm deletion of ' + name} onClick={finish}>Delete condition</button>
      </div>}
    </OptionDialog>}
  </>
}
