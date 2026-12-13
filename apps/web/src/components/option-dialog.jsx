import React, { useId, useLayoutEffect, useRef } from 'react'

// The caller owns the staged values. Native Escape and Cancel both discard them.
export function OptionDialog({ title, children, onFinish, onKeyDown }) {
  const modal = useRef(null)
  const heading = useId()
  useLayoutEffect(() => {
    const dialog = modal.current
    dialog.showModal()
    const initial = dialog.querySelector('input[type=search]') ?? dialog.querySelector('input[type=radio]:checked')
      ?? dialog.querySelector('input[type=radio]:enabled')
    initial?.focus()
  }, [])

  return <dialog ref={modal} className="creation-option-dialog panel" aria-labelledby={heading}
    onKeyDown={onKeyDown} onClose={event => onFinish(event.currentTarget.returnValue === 'apply')}>
    <div className="creation-option-header">
      <h3 id={heading}>{title}</h3>
      <button type="button" onClick={() => modal.current.close()}>Cancel</button>
    </div>
    {children(() => modal.current.close('apply'))}
  </dialog>
}
