import React, { useRef, useState } from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { Total } from '../components/totals.jsx'
import { EquipmentCatalog, EquipmentDetails, useEquipmentCatalog } from './equipment-catalog.jsx'
import { equipmentLoadout } from '../equipment.js'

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

export function Gear({ character, onNavigate, loadCatalog, onAddInventory, onEditInventory, onRemoveInventory,
  equipment, onToggleEquipment }) {
  const localCatalog = useEquipmentCatalog(equipment ? undefined : loadCatalog)
  const catalog = equipment?.catalog ?? localCatalog
  const loadout = equipment ?? equipmentLoadout(character, catalog.items)
  const heading = useRef(null)
  const [removalStatus, setRemovalStatus] = useState('')
  const [equipStatus, setEquipStatus] = useState('')
  const catalogItems = new Map(catalog.items.map(item => [item.id, item]))
  const classified = new Set([...loadout.weapons, ...loadout.armor].map(entry => entry.item))
  const generalInventory = character.inventory.filter(item => !classified.has(item))

  function removeItem(id) {
    const result = onRemoveInventory(id)
    if (result.ok) {
      setRemovalStatus(result.message || 'Item removed.')
      heading.current.focus()
    }
    return result
  }

  function inventoryRow(item, entry, kind) {
    const { id, name, weight, note, stockUnit, stockType, capacity, ammunition } = item
    const quantity = item.quantity ?? 1
    const stock = stockUnit === 'finished-dose'
      ? `${quantity} ${quantity === 1 ? 'dose' : 'doses'}`
      : `×${quantity}`
    const summary = [entry?.equipped && 'Equipped', stock, weight && `${weight}${quantity > 1 ? ' each' : ''}`]
      .filter(Boolean).join(' · ')
    const record = entry?.profile ?? catalogItems.get(item.catalogId)
    const target = entry?.legacyId ?? item.equipment ?? `inventory-${id}`
    const action = entry?.equipped ? 'Unequip' : 'Equip'
    const actions = entry && onToggleEquipment && (
      <button type="button" aria-label={`${action} ${name}`} disabled={quantity === 0 || Boolean(entry.blocked)}
        onClick={() => {
          const result = onToggleEquipment(id, kind)
          setEquipStatus(result.message || (result.ok ? `${name} ${entry.equipped ? 'unequipped' : 'equipped'}.` : 'Equipment could not be changed.'))
        }}>
        {action}
      </button>
    )
    return (
      <Disclosure key={id ?? name} label={name} summary={summary} actions={actions}>
        {entry?.equipped && (
          <button type="button" onClick={() => onNavigate('combat', `equipment-${target}`)}>
            View equipped details
          </button>
        )}
        {entry?.blocked && <p>{entry.blocked}</p>}
        {stockType && <p>Stock type: {stockTypes[stockType]}</p>}
        {!record && !item.catalogId && <p>{note || 'Not recorded'}</p>}
        {capacity != null && (
          <p>{item.loaded ?? 0}/{capacity} {ammunition && `${ammunition} `}rounds loaded</p>
        )}
        {record && <EquipmentDetails item={record} />}
        {onEditInventory && <InventoryEditor item={item} onEdit={onEditInventory} onRemove={removeItem} />}
      </Disclosure>
    )
  }

  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Gear</h2>
      <h3>Weapons</h3>
      {loadout.weapons.length ? loadout.weapons.map(entry => inventoryRow(entry.item, entry, 'weapons')) : <p>No weapons recorded.</p>}
      <h3>Armor</h3>
      {loadout.armor.length ? loadout.armor.map(entry => inventoryRow(entry.item, entry, 'armor')) : <p>No armor recorded.</p>}
      <p className="status gear-equip-status" role="status">{equipStatus}</p>
      <h3 tabIndex={-1} ref={heading}>Inventory</h3>
      <Total stat={character.carriedWeight} />
      {removalStatus && <p className="status" role="status">{removalStatus}</p>}
      {generalInventory.length ? generalInventory.map(item => inventoryRow(item)) : <p>No other inventory recorded.</p>}
      {onAddInventory && (
        <div className="gear-add">
          {loadCatalog && <EquipmentCatalog catalog={catalog} onAdd={onAddInventory} />}
          <FreeFormItem onAdd={onAddInventory} />
        </div>
      )}
    </section>
  )
}
