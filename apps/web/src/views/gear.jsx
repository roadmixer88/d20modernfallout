import React, { useRef, useState } from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { Total } from '../components/totals.jsx'
import { EquipmentCatalog, EquipmentDetails, useEquipmentCatalog } from './equipment-catalog.jsx'

const stockTypes = {
  ingredient: 'Ingredients',
  SEC: 'SEC',
  MFC: 'MFC',
  ammunition: 'Reserve ammunition',
}

function CustomFields({ item = {} }) {
  return (
    <>
      {!item.equipment && (
        <label>
          Item name
          <input name="name" defaultValue={item.name} required />
        </label>
      )}
      <label>
        Weight per item
        <input name="weight" defaultValue={item.weight} placeholder="e.g. 2 lb" />
      </label>
      <label>
        Stock type
        <select name="stockType" key={item.stockType ?? ''} defaultValue={item.stockType ?? ''}>
          <option value="">General stock</option>
          {Object.entries(stockTypes).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
        </select>
      </label>
      <label>
        Notes
        <textarea name="note" rows="2" defaultValue={item.note} />
      </label>
    </>
  )
}

function readInventoryForm(form) {
  const fields = Object.fromEntries(new FormData(form))
  if ('quantity' in fields) fields.quantity = Number(fields.quantity)
  if ('loaded' in fields) fields.loaded = Number(fields.loaded)
  return fields
}

function FreeFormItem({ onAdd }) {
  const [feedback, setFeedback] = useState('')

  function add(event) {
    event.preventDefault()
    const result = onAdd(readInventoryForm(event.currentTarget))
    setFeedback(result.message || (result.ok ? 'Item added.' : 'Could not add item.'))
    if (result.ok) event.currentTarget.reset()
  }

  return (
    <Disclosure label="Add free-form item">
      <form onSubmit={add} className="gear-form">
        <div className="gear-fields">
          <CustomFields />
          <label>
            Quantity
            <input name="quantity" defaultValue="1" type="number" min="1" step="1" required />
          </label>
        </div>
        <button type="submit">Add free-form item</button>
        <p className="status" role="status">{feedback}</p>
      </form>
    </Disclosure>
  )
}

function InventoryEditor({ item, onEdit, onRemove }) {
  const [feedback, setFeedback] = useState('')
  const [confirming, setConfirming] = useState(false)
  const removeButton = useRef(null)

  function save(event) {
    event.preventDefault()
    const result = onEdit(item.id, readInventoryForm(event.currentTarget))
    setFeedback(result.message || (result.ok ? 'Item saved.' : 'Could not save item.'))
  }

  function remove() {
    const result = onRemove(item.id)
    if (!result.ok) setFeedback(result.message || 'Could not remove item.')
  }

  function keepItem() {
    setConfirming(false)
    removeButton.current.focus()
  }

  return (
    <form onSubmit={save} onReset={() => setFeedback('Edit canceled.')} className="gear-form">
      <div className="gear-fields">
        {!item.catalogId && <CustomFields item={item} />}
        {item.capacity == null ? (
          <label>
            {item.stockUnit === 'finished-dose' ? 'Finished doses' : 'Quantity'}
            <input name="quantity" defaultValue={item.quantity ?? 1} type="number" min="0" step="1" required />
          </label>
        ) : (
          <label>
            Loaded rounds
            <input name="loaded" defaultValue={item.loaded ?? 0} type="number" min="0" max={item.capacity}
              step="1" required />
          </label>
        )}
      </div>
      <div className="edit-controls">
        <button type="submit">Save</button>
        <button type="reset">Cancel</button>
        <button type="button" ref={removeButton} aria-expanded={confirming} onClick={() => setConfirming(true)}>
          Remove item
        </button>
      </div>
      {confirming && (
        <>
          <p role="alert">Remove {item.name} from inventory?</p>
          <div className="edit-controls">
            <button type="button" onClick={remove}>Confirm removal</button>
            <button type="button" onClick={keepItem} autoFocus>Keep item</button>
          </div>
        </>
      )}
      <p className="status" role="status">{feedback}</p>
    </form>
  )
}

export function Gear({ character, onNavigate, loadCatalog, onAddInventory, onEditInventory, onRemoveInventory }) {
  const catalog = useEquipmentCatalog(loadCatalog)
  const heading = useRef(null)
  const [removalStatus, setRemovalStatus] = useState('')
  const catalogItems = new Map(catalog.items.map(item => [item.id, item]))

  function removeItem(id) {
    const result = onRemoveInventory(id)
    if (result.ok) {
      setRemovalStatus(result.message || 'Item removed.')
      heading.current.focus()
    }
    return result
  }

  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Gear</h2>
      <Total stat={character.carriedWeight} />
      <h3 tabIndex={-1} ref={heading}>Inventory</h3>
      {removalStatus && <p className="status" role="status">{removalStatus}</p>}
      {character.inventory.length ? character.inventory.map(item => {
        const { id, name, weight, equipment, note, stockUnit, stockType, capacity, ammunition } = item
        const quantity = item.quantity ?? 1
        const stock = stockUnit === 'finished-dose'
          ? `${quantity} ${quantity === 1 ? 'dose' : 'doses'}`
          : `×${quantity}`
        const summary = [stock, weight && `${weight}${quantity > 1 ? ' each' : ''}`].filter(Boolean).join(' · ')
        const record = catalogItems.get(item.catalogId)

        return (
          <Disclosure key={id ?? name} label={name} summary={summary}>
            {equipment && (
              <button type="button" onClick={() => onNavigate('combat', `equipment-${equipment}`)}>
                View equipped details
              </button>
            )}
            {stockType && <p>Stock type: {stockTypes[stockType]}</p>}
            {!equipment && !item.catalogId && <p>{note || 'Not recorded'}</p>}
            {capacity != null && (
              <p>{item.loaded ?? 0}/{capacity} {ammunition && `${ammunition} `}rounds loaded</p>
            )}
            {record && <EquipmentDetails item={record} />}
            {onEditInventory && (
              <InventoryEditor item={item} onEdit={onEditInventory} onRemove={removeItem} />
            )}
          </Disclosure>
        )
      }) : <p>No inventory recorded.</p>}
      {onAddInventory && (
        <div className="gear-add">
          {loadCatalog && <EquipmentCatalog catalog={catalog} onAdd={onAddInventory} />}
          <FreeFormItem onAdd={onAddInventory} />
        </div>
      )}
    </section>
  )
}
