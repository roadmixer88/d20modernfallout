import React, { useRef, useState } from 'react'
import { CharacterOptions } from '../components/character-options.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'

function originDetails(option) {
  return option.details.map(([label, text]) => <p key={label}><strong>{label}</strong> · {text}</p>)
}

function OriginBrowser({ field, options, current, description, preview, onFinish }) {
  const [choice, setChoice] = useState(current)
  const changing = choice && choice !== current
  const { previous, proposed, warnings = [] } = changing ? preview(choice.name) : {}
  const showTotals = field === 'species' && proposed
  return <OptionDialog title={'Choose ' + field} onFinish={apply => onFinish(apply && changing ? choice.name : null)}
    onKeyDown={event => {
      if (event.key === 'Enter' && event.target.type === 'radio') {
        event.preventDefault()
        event.currentTarget.querySelector('.creation-primary').focus()
      }
    }}>
    {apply => <>
      <CharacterOptions embedded compact title={'Choose ' + field} options={options} selectedId={choice?.id}
        description={description} renderDetails={originDetails} onSelect={option => setChoice(option)} />
      <div className={'class-selection origin-selection ' + field + '-selection'}>
        <div className="class-actions">
          <strong aria-live="polite">{changing && current ? current.name + ' → ' + choice.name : choice?.name ?? 'Select a background'}</strong>
          <button type="button" className="creation-primary" disabled={!choice} onClick={apply}>Apply {field}</button>
        </div>
        {(showTotals || warnings.length > 0) && <div className="class-impact" key={choice.id} tabIndex={0} aria-live="polite">
          {showTotals && <p>{[
            ['Effective level', 'effectiveLevel'], ['HP', 'maxHP'], ['Skill points', 'skillPoints'], ['Defense', 'defense'],
          ].map(([label, key]) => label + ' ' + (previous ? previous[key] + ' → ' : '') + proposed[key]).join(' · ')}</p>}
          {warnings.length > 0 && <ul>{warnings.map(message => <li key={message}>{message}</li>)}</ul>}
        </div>}
      </div>
    </>}
  </OptionDialog>
}

export function OriginPicker({ field, label, current, summary, update, ...browser }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  return <>
    <div className={'class-summary ' + field + '-summary'}>
      <div className="class-actions">
        <strong>{label} · {current?.name ?? 'Required'}</strong>
        <button ref={trigger} type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {current ? 'Change ' : 'Choose '}{field}
        </button>
      </div>
      <p>{summary}</p>
    </div>
    {open && <OriginBrowser {...browser} field={field} current={current} onFinish={value => {
      if (value) update({ [field]: value })
      setOpen(false)
      trigger.current.focus()
    }} />}
  </>
}
