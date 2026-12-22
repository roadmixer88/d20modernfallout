import React, { useLayoutEffect, useRef, useState } from 'react'

export function EditField({ field, label, value, type = 'text', required = false, list, options, onEdit }) {
  const [status, setStatus] = useState('')
  const control = useRef(null)
  const attributes = { id: `edit-${field}`, name: 'value', defaultValue: value ?? '', required, ref: control }

  // A condition can change a resource after its uncontrolled field has been edited.
  useLayoutEffect(() => {
    if (field === 'hp' || field === 'actionPoints') control.current.value = value ?? ''
  }, [field, value])

  function save(event) {
    event.preventDefault()
    const result = onEdit(field, control.current.value)
    setStatus(result.message)
    if (result.ok) control.current.value = result.value ?? ''
    control.current.focus()
  }

  function cancel(event) {
    event.preventDefault()
    control.current.value = value ?? ''
    setStatus('Edit canceled.')
    control.current.focus()
  }

  return (
    <form className="editor" onSubmit={save} onReset={cancel}>
      <label htmlFor={attributes.id}>{label}</label>
      <div className="edit-controls">
        {options ? (
          <select {...attributes}>{options.map(option => <option key={option}>{option}</option>)}</select>
        ) : type === 'textarea' ? (
          <textarea {...attributes} rows="4" />
        ) : (
          <input {...attributes} list={list} type={type} step={type === 'number' ? 'any' : undefined} />
        )}
        <button type="submit">Save</button>
        <button type="reset">Cancel</button>
      </div>
      <span className="status" role="status">{status}</span>
    </form>
  )
}
