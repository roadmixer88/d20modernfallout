import React, { useRef, useState } from 'react'
import { CharacterOptions } from '../components/character-options.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'

const limit = 2
const followUps = {
  'Tech Wizard': 'After applying traits, choose the skill Tech Wizard improves.',
  'Good Natured': 'After applying traits, you can exchange Simple Weapons Proficiency if you have it.',
  'Fear the Reaper': 'After applying traits, choose your extra feat in the Feats section.',
}

function TraitDialog({ options, initial, onFinish }) {
  const [staged, setStaged] = useState(initial)
  const selected = staged.map(name => options.find(option => option.name === name))
  const invalid = selected.some(option => option?.status !== 'available')
  const remove = name => setStaged(staged.filter(item => item !== name))
  return <OptionDialog title="Choose traits" onFinish={apply => onFinish(apply ? staged : undefined)}>
    {apply => <>
      <CharacterOptions embedded title="Starting traits" effectLabel="Effects" options={options}
        selectedIds={selected.map(option => option?.id)} selectionLimit={limit}
        renderFollowUp={({ name }) => followUps[name] && <p>{followUps[name]}</p>}
        onSelect={(option, checked) => checked ? setStaged([...staged, option.name]) : remove(option.name)} />
      <div className="trait-selection">
        <div className="trait-actions">
          <strong role="status">{staged.length} of {limit} selected</strong>
          {staged.length > 0 && <button type="button" className="text-button" onClick={() => setStaged([])}>Clear all</button>}
          <button type="button" className="creation-primary" onClick={apply}
            disabled={invalid || staged.length > limit}>Apply traits</button>
        </div>
        {invalid && <p className="creation-error">Remove unavailable traits before applying.</p>}
        <div className="trait-chips" role="group" aria-label="Selected traits">
          {staged.map((name, index) => <button type="button" key={name} aria-label={'Remove ' + name}
            onClick={() => remove(name)}>{name}{selected[index]?.status !== 'available' && ' · unavailable'} ×</button>)}
        </div>
      </div>
    </>}
  </OptionDialog>
}

export function TraitPicker({ options, value, onChange }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  const names = [...new Set(value.filter(Boolean))]
  return <>
    <div className="trait-actions">
      <strong role="status">{names.length} of {limit} selected · Optional</strong>
      {names.length > 1 && <button type="button" className="text-button" onClick={() => {
        onChange([])
        trigger.current.focus()
      }}>Clear all</button>}
      <button type="button" ref={trigger} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {names.length ? 'Edit traits' : 'Choose traits'}
      </button>
    </div>
    {names.map(name => {
      const option = options.find(item => item.name === name)
      return <div key={name} className="chosen-trait">
        <div>
          <strong>{name}</strong>
          {option?.status === 'available'
            ? <p>{option.summary ?? option.benefit}</p>
            : <p className="creation-error">Inactive · {option?.reason || 'Unavailable.'} Remove or replace this trait.</p>}
        </div>
        <button type="button" className="text-button" aria-label={'Remove ' + name} onClick={() => {
          onChange(names.filter(item => item !== name))
          trigger.current.focus()
        }}>Remove</button>
      </div>
    })}
    {open && <TraitDialog options={options} initial={names} onFinish={next => {
      if (next) onChange(next)
      setOpen(false)
      trigger.current.focus()
    }} />}
  </>
}
