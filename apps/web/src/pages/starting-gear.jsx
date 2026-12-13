import React, { useId, useLayoutEffect, useRef, useState } from 'react'
import { resolveStartingEquipment } from '../../../../packages/rules/starting-equipment.js'
import { rollDice } from '../../../../packages/rules/dice.js'

const activeOrigin = ({ species, background }) => species === 'Human' ? background : species

function GearItem({ item }) {
  return <li>
    {item.name}
    {item.quantity > 1 && ' × ' + item.quantity}
    {item.capacity !== undefined && ' · ' + item.loaded + '/' + item.capacity + ' loaded'}
    {item.note && ' · ' + item.note}
  </li>
}

function EquipmentDialog({ config, packagePreview, onChange, onClose, onApply }) {
  const dialog = useRef(null)
  const title = useRef(null)
  const applying = useRef(false)
  const titleId = useId()
  const { packageName, sourcePages, stockLabel, stockGate, requiredRolls, groups, inventory, problems } = packagePreview

  useLayoutEffect(() => {
    dialog.current.showModal()
    title.current.focus()
  }, [])

  function roll(id) {
    if (config.rolls?.[id] !== undefined) return
    onChange({ rolls: { ...config.rolls, [id]: rollDice('1d100').total } })
  }

  function choose(id, value) {
    onChange({
      selections: { ...config.selections, [id]: value },
      loaded: { ...config.loaded, [id]: 0 },
    })
  }

  return <dialog ref={dialog} className="starting-gear-dialog panel" aria-labelledby={titleId}
    onClose={() => {
      if (applying.current) onApply()
      onClose()
    }} onKeyDown={event => {
      if (event.key === 'Enter' && event.target.tagName === 'INPUT') event.preventDefault()
    }}>
    <div className="creation-review-title">
      <h2 ref={title} id={titleId} tabIndex={-1}>Starting gear · {packageName}</h2>
      <button type="button" onClick={() => dialog.current.close()}>Close</button>
    </div>
    {stockLabel && <p>Stock source · {stockLabel}</p>}
    {stockGate && <label>{stockGate.label}
      <select value={config[stockGate.id] === undefined ? '' : String(config[stockGate.id])}
        onChange={event => onChange({ [stockGate.id]: event.target.value === '' ? undefined : event.target.value === 'true' })}>
        <option value="">Choose…</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    </label>}
    {requiredRolls.map(({ id, label, result, outcome }) => <div key={id}>
      {result === undefined
        ? <button type="button" onClick={() => roll(id)}>Roll d100 · {label}</button>
        : <p role="status">{label} · {result}{outcome && ' · ' + outcome}</p>}
    </div>)}
    {groups.map(group => {
      const selected = config.selections?.[group.id] ?? ''
      const chosen = group.options.find(option => option.id === selected)
      const stockHelp = titleId + '-' + group.id + '-stock'
      return <fieldset key={group.id}>
        <legend>{group.label}</legend>
        {group.requiresStock && <p id={stockHelp}>Choose an item you have confirmed is in stock.</p>}
        <label>Choose an item
          <select aria-label={group.label} aria-describedby={group.requiresStock ? stockHelp : undefined}
            value={chosen ? selected : ''}
            onChange={event => choose(group.id, event.target.value)}>
            <option value="">Choose…</option>
            {group.options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {chosen && group.reloads > 0 && <p>Package allowance · {group.reloads} spare {group.reloads === 1 ? 'reload' : 'reloads'}</p>}
        {chosen?.capacity !== undefined && <label>{(chosen.magazineType === 'cell' ? 'Charges' : 'Rounds') + ' loaded in ' + chosen.name}
          <input type="number" min={0} max={chosen.capacity} step={1} value={config.loaded?.[group.id] ?? 0}
            onChange={event => onChange({
              loaded: { ...config.loaded, [group.id]: event.target.value === '' ? 0 : event.target.valueAsNumber },
            })} />
        </label>}
      </fieldset>
    })}
    <section aria-label="Equipment preview">
      <h3>Equipment preview</h3>
      <ul>{inventory.map((item, index) => <GearItem key={index} item={item} />)}</ul>
    </section>
    {!!problems.length && <ul className="creation-error">{problems.map(problem => <li key={problem}>{problem}</li>)}</ul>}
    <p className="source">Fallout d20 Rules, PDF {sourcePages.length === 1 ? 'p.' : 'pp.'} {sourcePages.join(', ')} · Approved campaign starting packages</p>
    <div className="creation-actions">
      <button className="creation-primary" type="button" disabled={problems.length > 0} onClick={() => {
        applying.current = true
        dialog.current.close()
      }}>Apply starting gear</button>
    </div>
  </dialog>
}

export function StartingGear({ draft, update }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  const packageName = activeOrigin(draft)
  const applied = draft.startingGear?.packageName === packageName ? draft.startingGear : null
  const pending = draft.startingGearDraft?.packageName === packageName ? draft.startingGearDraft : null
  const configuration = pending ?? applied ?? {}
  const evaluate = input => resolveStartingEquipment({ ...input, species: draft.species, background: draft.background })
  const applicable = evaluate(configuration)
  const appliedPackage = applied ? evaluate(applied) : null

  function end() {
    setOpen(false)
    trigger.current?.focus()
  }

  return <div className="creation-starting-gear">
    <button ref={trigger} type="button" aria-haspopup="dialog" disabled={!applicable.packageName}
      onClick={() => setOpen(true)}>{applied ? 'Edit starting gear package' : 'Choose starting gear package'}</button>
    {draft.startingGear && <>
      {!applied && <p>The applied {draft.startingGear.packageName} package is for a previous origin.</p>}
      <button type="button" onClick={() => {
        update({ startingGear: null })
        trigger.current?.focus()
      }}>Remove applied starting gear</button>
    </>}
    {appliedPackage && <ul aria-label="Applied starting gear">
      {appliedPackage.inventory.map((item, index) => <GearItem key={index} item={item} />)}
    </ul>}
    {open && applicable.packageName && <EquipmentDialog
      config={configuration} packagePreview={applicable}
      onChange={patch => update({ startingGearDraft: { ...configuration, ...patch, packageName } })}
      onClose={end}
      onApply={() => update({ startingGear: { ...configuration, packageName: applicable.packageName } })} />}
  </div>
}
