import React, { useRef, useState } from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { Total } from '../components/totals.jsx'
import { EquipmentCatalog, EquipmentDetails, useEquipmentCatalog } from './equipment-catalog.jsx'
import { equipmentLoadout } from '../equipment.js'
import { consumableProfile, consumableProfiles, consumableTargets } from '../consumables.js'

const stockTypes = {
  ingredient: 'Ingredients',
  SEC: 'SEC',
  MFC: 'MFC',
  ammunition: 'Reserve ammunition',
  consumable: 'Consumable',
}

function CustomFields({ item = {} }) {
  const [stockType, setStockType] = useState(item.stockType ?? '')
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
        <select name="stockType" defaultValue={item.stockType ?? ''} onChange={event => setStockType(event.target.value)}>
          <option value="">General stock</option>
          {Object.entries(stockTypes).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
        </select>
      </label>
      {stockType === 'consumable' && <>
        <label>Effect modifier
          <select name="effectTarget" defaultValue={item.effectTarget ?? ''}>
            <option value="">Description only</option>
            {Object.entries(consumableTargets).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Modifier amount
          <input name="effectAmount" type="number" step="1" defaultValue={item.effectAmount} />
        </label>
      </>}
      <label>
        {stockType === 'consumable' ? 'Effect description' : 'Notes'}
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
  const [revision, setRevision] = useState(0)

  function add(event) {
    event.preventDefault()
    const result = onAdd(readInventoryForm(event.currentTarget))
    setFeedback(result.message || (result.ok ? 'Item added.' : 'Could not add item.'))
    if (result.ok) {
      event.currentTarget.reset()
      setRevision(value => value + 1)
    }
  }

  return (
    <Disclosure label="Add free-form item">
      <form onSubmit={add} className="gear-form">
        <div className="gear-fields">
          <CustomFields key={revision} />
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
  const [revision, setRevision] = useState(0)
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
    <form onSubmit={save} onReset={() => {
      setRevision(value => value + 1)
      setFeedback('Edit canceled.')
    }} className="gear-form">
      <div className="gear-fields">
        {!item.catalogId && <CustomFields key={`${item.stockType ?? ''}:${revision}`} item={item} />}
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
  equipment, onToggleEquipment, consumables, onUseConsumable, onAddWithdrawal }) {
  const localCatalog = useEquipmentCatalog(equipment ? undefined : loadCatalog)
  const catalog = equipment?.catalog ?? localCatalog
  const loadout = equipment ?? equipmentLoadout(character, catalog.items)
  const heading = useRef(null)
  const [removalStatus, setRemovalStatus] = useState('')
  const [equipStatus, setEquipStatus] = useState('')
  const [useStatus, setUseStatus] = useState('')
  const profiles = consumables ?? consumableProfiles(catalog.items)
  const withdrawals = (character.conditions ?? []).filter(condition => condition?.kind === 'withdrawal')
  const withdrawalProfiles = profiles.filter(profile => profile.withdrawal && !/^none\.?$/i.test(profile.withdrawal))
  const catalogItems = new Map(catalog.items.map(item => [item.id, item]))
  const classified = new Set([...loadout.weapons, ...loadout.armor].map(entry => entry.item))
  const supplies = character.inventory.flatMap(item => {
    const profile = !classified.has(item) && consumableProfile(item, profiles)
    if (!profile) return []
    classified.add(item)
    return [{ item, profile }]
  })
  const generalInventory = character.inventory.filter(item => !classified.has(item))

  function removeItem(id) {
    const result = onRemoveInventory(id)
    if (result.ok) {
      setRemovalStatus(result.message || 'Item removed.')
      heading.current.focus()
    }
    return result
  }

  function useItem(item, recoveryId) {
    const result = onUseConsumable(item.id, recoveryId)
    setUseStatus(result.message || (result.ok ? `Used ${item.name}.` : 'Consumable could not be used.'))
  }

  function inventoryRow(item, entry, kind, consumable) {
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
    const equipAction = entry && onToggleEquipment && (
      <button type="button" aria-label={`${action} ${name}`} disabled={quantity === 0 || Boolean(entry.blocked)}
        onClick={() => {
          const result = onToggleEquipment(id, kind)
          setEquipStatus(result.message || (result.ok ? `${name} ${entry.equipped ? 'unequipped' : 'equipped'}.` : 'Equipment could not be changed.'))
        }}>
        {action}
      </button>
    )
    const treatment = consumable?.conditionAction === 'recover'
    const useAction = consumable && !treatment && onUseConsumable && (
      <button type="button" aria-label={`Use ${name}`} disabled={quantity === 0} onClick={() => useItem(item)}>
        Use
      </button>
    )
    return (
      <Disclosure key={id ?? name} label={name} summary={summary} actions={equipAction || useAction}>
        {entry?.equipped && (
          <button type="button" onClick={() => onNavigate('combat', `equipment-${target}`)}>
            View equipped details
          </button>
        )}
        {entry?.blocked && <p>{entry.blocked}</p>}
        {stockType && <p>Stock type: {stockTypes[stockType]}</p>}
        {consumable?.effect && !record && <p>{consumable.effect}</p>}
        {!record && !item.catalogId && !consumable?.effect && <p>{note || 'Not recorded'}</p>}
        {capacity != null && (
          <p>{item.loaded ?? 0}/{capacity} {ammunition && `${ammunition} `}rounds loaded</p>
        )}
        {record && <EquipmentDetails item={record} />}
        {treatment && onUseConsumable && (
          withdrawals.length ? <form className="gear-form" onSubmit={event => {
            event.preventDefault()
            useItem(item, new FormData(event.currentTarget).get('recovery'))
          }}>
            <label>Withdrawal to treat
              <select name="recovery" defaultValue="" required>
                <option value="" disabled>Choose withdrawal</option>
                {withdrawals.map(condition => <option key={condition.id} value={condition.id}>{condition.name}</option>)}
              </select>
            </label>
            <button type="submit" disabled={quantity === 0}>Use {name}</button>
          </form> : <p>Add a withdrawal condition before using {name}.</p>
        )}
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
      <h3>Consumables</h3>
      {supplies.length ? supplies.map(({ item, profile }) => inventoryRow(item, null, null, profile)) : <p>No consumables recorded.</p>}
      {onAddWithdrawal && withdrawalProfiles.length > 0 && <Disclosure label="Track withdrawal">
        <form className="gear-form" onSubmit={event => {
          event.preventDefault()
          const result = onAddWithdrawal(new FormData(event.currentTarget).get('withdrawal'))
          setUseStatus(result.message || 'Withdrawal added to Conditions.')
          if (result.ok) event.currentTarget.reset()
        }}>
          <label>Chem
            <select name="withdrawal" defaultValue="" required>
              <option value="" disabled>Choose a chem</option>
              {withdrawalProfiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
            </select>
          </label>
          <button type="submit">Add withdrawal</button>
        </form>
      </Disclosure>}
      <p className="status gear-equip-status" role="status">{useStatus}</p>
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
