import { DiceText } from '../components/inline-roll.jsx'
import React, { useRef, useState } from 'react'
import { HistoricalArmor } from './historical-armor.jsx'
import { BrainBuster } from './brain-buster.jsx'
import { FutureGear, FutureLoad } from './future-gear.jsx'
import { GravityWeapons } from './gravity-weapons.jsx'
import { eligibleWeapon } from '../../../../packages/rules/future-ammo.js'
import { ApocalypseGear, ApocalypseLoad, DebrisWarning } from './apocalypse-gear.jsx'
import { ScratchArmor } from './scratch-armor.jsx'
import { heldShield, isShield } from '../../../../packages/rules/shield.js'
import { PrototypeArmor } from './prototype-armor.jsx'
import { useCatalog } from '../catalog.js'
import { combatActionBlock, isDefending } from '../../../../packages/rules/total-defense.js'
import { armorProtection } from '../../../../packages/rules/armor-fitting.js'
import { Pl7Firearms, Pl7Reload } from './pl7-firearms.jsx'
import { SpecialAmmunition } from './special-ammunition.jsx'
import { TechWeapons } from './tech-weapons.jsx'
import { Transactions } from './transactions.jsx'
import { CarrierLoad } from './carrier-load.jsx'
import { SoundSuppressor } from './sound-suppressor.jsx'
import { FutureGrenades, GrenadeUse } from './future-grenades.jsx'
import { resolveGrenade } from '../../../../packages/rules/future-grenades.js'
import { gaussId, plasmaId, resolvePrototype } from '../../../../packages/rules/prototype-gear.js'
import { PrototypeGear } from './prototype-gear.jsx'
import { ReloadTime } from './reload-time.jsx'
import { carrying, itemWeight, incompleteLoad } from '../../../../packages/rules/carrying.js'
import { injuryStatus } from '../../../../packages/rules/injury-recovery.js'
import { addictionChance, psychoticApplies, reducedChemHealing } from '../../../../packages/rules/chem-effects.js'
import { Disclosure } from '../components/disclosure.jsx'
import { Total } from '../components/totals.jsx'
import { EquipmentCatalog, EquipmentDetails } from './equipment-catalog.jsx'
import { equipmentLoadout } from '../equipment.js'
import { formatWeight, unitWeight, weightSummary } from '../character-inventory.js'
import { downloadEquipment, parseEquipment } from '../custom-equipment.js'
import { CustomEquipmentDialog } from './custom-equipment-dialog.jsx'
import { LinkEquipmentDialog } from './link-equipment-dialog.jsx'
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
        Weight per item (lb)
        <input name="weight" defaultValue={item.weight} placeholder="e.g. 0.5 lb"
          onChange={event => {
            const input = event.currentTarget
            input.setCustomValidity(input.value.trim() && unitWeight(input.value) == null
              ? 'Enter a nonnegative weight in pounds or leave blank.' : '')
          }} />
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
  if (fields.loaded === '') delete fields.loaded
  else if ('loaded' in fields) fields.loaded = Number(fields.loaded)
  if ('localWeight' in fields) {
    fields.weight = fields.localWeight === '' ? '' : `${fields.localWeight} lb`
    fields.localWeight = true
  }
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

function ArmorFit({ entry, onEdit, onStatus }) {
  const { item, fitting } = entry
  const { species, type, category, deathclaw, approved, stripped } = fitting
  function change(nextType, confirmed = false) {
    const armorFit = nextType ? { species, category, type: nextType, approved: confirmed } : null
    const result = onEdit(item.id, { armorFit })
    onStatus(result.message || (result.ok ? 'Armor fit saved.' : 'Could not save armor fit.'))
  }
  return <div className="gear-form">
    <label>Armor fit for {item.name}
      <select value={type} disabled={!onEdit || item.quantity === 0} onChange={event => change(event.target.value)}>
        <option value="">Unconfirmed</option>
        <option value="resized">Resized for {species}</option>
        <option value="purpose-built">Made for {species}</option>
      </select>
    </label>
    {deathclaw && <>
      <label><input type="checkbox" checked={approved} disabled={!onEdit || !type}
        onChange={event => change(type, event.target.checked)} /> GM approved this suit</label>
      <small>Fitted light armor adds a −2 armor check penalty.</small>
    </>}
    {stripped && <small>Resizing removes Strength augmentation and environmental protection, even with the helmet.</small>}
    {item.quantity > 1 && <small>Fit applies to one worn suit only. Track differently fitted suits on separate rows.</small>}
  </div>
}

function InventoryEditor({ item, record, onEdit, onRemove }) {
  const [feedback, setFeedback] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [revision, setRevision] = useState(0)
  const removeButton = useRef(null)
  const fixed = item.prototypeWeapon || item.prototypeGrenade || item.pl7Weapon || item.pl7Supply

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
        {!fixed && !item.catalogId && !item.customEquipment && !item.futureLot && !item.futureLoad &&
          <CustomFields key={`${item.stockType ?? ''}:${revision}`} item={item} />}
        {item.catalogId && record?.weightLb == null && (item.localWeight || unitWeight(item.weight) == null) &&
          <label>
            Weight per {record?.packQuantity > 1 ? 'pack' : item.stockUnit === 'finished-dose' ? 'dose' : 'item'} (lb)
            <input name="localWeight" type="number" step="any" min="0" placeholder="Unknown"
              defaultValue={unitWeight(item.weight) ?? ''} />
          </label>}
        {!fixed && (item.capacity == null || item.quantity !== 1) && (
          <label>
            {item.stockUnit === 'finished-dose' ? 'Finished doses' : record?.packQuantity > 1 ? 'Packs' : 'Quantity'}
            <input key={item.quantity} name="quantity" defaultValue={item.quantity ?? 1} type="number" min="0" step="1" required />
          </label>
        )}
        {!fixed && !item.apocalypse && !item.futureLoad && item.capacity != null && item.quantity !== 0 && (
          <label>
            Loaded rounds
            <input key={`${item.capacity}:${item.loaded}`} name="loaded" defaultValue={item.loaded ?? ''} placeholder="Unknown" type="number" min="0" max={item.capacity}
              step="1" required={item.loaded != null} />
          </label>
        )}
      </div>
      <div className="edit-controls">
        {!fixed && !item.apocalypse && <button type="submit">Save</button>}
        {!fixed && !item.apocalypse && <button type="reset">Cancel</button>}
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

function AddItem({ catalog, loadCatalog, onAddInventory, onNavigate, onCustom, character, feedback, setFeedback }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  function closePanel() {
    setOpen(false)
    trigger.current.focus()
  }

  return <>
    <div className="gear-toolbar">
      <h2 id="section-heading" tabIndex={-1}>Gear</h2>
      <button type="button" className="gear-add-toggle" ref={trigger} aria-expanded={open}
        aria-controls="gear-add-panel" onClick={open ? closePanel : () => setOpen(true)}>
        {open ? 'Close' : 'Add item'}
      </button>
    </div>
    <div className="gear-add" id="gear-add-panel" hidden={!open} onKeyDown={event => {
      if (event.key === 'Escape' && !event.defaultPrevented) closePanel()
    }}>
      {loadCatalog && <EquipmentCatalog catalog={catalog} onAdd={onAddInventory} />}
      <div className="gear-add-actions">
        {onNavigate && <button type="button" onClick={() => onNavigate('catalog')}>Browse full catalog</button>}
        {['weapon', 'armor'].map(kind => <button type="button" key={kind} aria-haspopup="dialog"
          onClick={() => onCustom({ kind })}>Add custom {kind}</button>)}
      </div>
      <p className="status gear-equip-status" role="status">{feedback}</p>
      <FreeFormItem onAdd={onAddInventory} />
      <Disclosure label="Specialist weapons">
        <ApocalypseGear onAdd={onAddInventory} />
        <FutureGear onAdd={onAddInventory} />
        <Pl7Firearms onAdd={onAddInventory} />
        <FutureGrenades onAdd={onAddInventory} />
        <GravityWeapons onAdd={onAddInventory} />
        <BrainBuster onAdd={onAddInventory} />
      </Disclosure>
      <Disclosure label="Specialist armor">
        <button type="button" onClick={() => {
          const result = onAddInventory({ name: 'Improvised shield', weight: '7 lb', note: 'Apocalypse p. 27 · 3 TU' })
          setFeedback(result.message || (result.ok ? 'Shield added. Open it under Inventory to hold it.' : 'Could not record shield.'))
        }}>Record acquired improvised shield (7 lb · 3 TU)</button>
        <PrototypeArmor character={character} onAdd={onAddInventory} />
        <HistoricalArmor character={character} onAdd={onAddInventory} />
        <ScratchArmor onAdd={onAddInventory} />
      </Disclosure>
      <button type="button" className="gear-add-close" onClick={closePanel}>Close and return to inventory</button>
    </div>
  </>
}

export function Gear({ character, recordRoll, onRoll, onSaveTrade, onNavigate, loadCatalog, onAddInventory, onEditInventory, onRemoveInventory, onLinkInventory,
  equipment, onToggleEquipment, consumables, onUseConsumable, onAddWithdrawal, onUsePrototype, onReloadWeapon }) {
  const localCatalog = useCatalog(equipment ? undefined : loadCatalog)
  const catalog = equipment?.catalog ?? localCatalog
  const loadout = equipment ?? equipmentLoadout(character, catalog.items)
  const headings = useRef({})
  const [removalStatus, setRemovalStatus] = useState(null)
  const [addStatus, setAddStatus] = useState('')
  const [rowStatus, setRowStatus] = useState(null)
  const [withdrawalStatus, setWithdrawalStatus] = useState('')
  const [editor, setEditor] = useState(null)
  const [linking, setLinking] = useState(null)
  const profiles = consumables ?? consumableProfiles(catalog.items)
  const current = character.conditions ?? []
  const defending = isDefending(character)
  const equipBlocked = Boolean(combatActionBlock(character))
  const dead = injuryStatus(character)?.phase === 'dead'
  const withdrawals = current.filter(c => c.kind === 'withdrawal')
  const treatments = [...withdrawals, ...current.filter(c => c.kind === 'addiction'
    && !withdrawals.some(w => w.sourceId === c.sourceId))]
  const withdrawalProfiles = profiles.filter(profile => profile.conditionAction !== 'tracking-only'
    && profile.addictionChancePercent && !treatments.some(c => c.sourceId === profile.id))
  const catalogItems = new Map(catalog.items.map(item => [item.id, item]))
  const classified = new Set([...loadout.weapons, ...loadout.armor].map(entry => entry.item))
  const supplies = character.inventory.flatMap(item => {
    const profile = !classified.has(item) && consumableProfile(item, profiles)
    if (!profile) return []
    classified.add(item)
    return [{ item, profile }]
  })
  const generalInventory = character.inventory.filter(item => !classified.has(item))
  const load = carrying(character, loadout.activeArmor)
  const { unknown } = load

  function saveCustom(customEquipment) {
    const result = editor.item ? onEditInventory(editor.item.id, { customEquipment }) : onAddInventory({ customEquipment })
    if (result.ok) {
      if (editor.item) setRowStatus({ id: editor.item.id, message: result.message || customEquipment.name + ' updated.' })
      else setAddStatus(result.message || customEquipment.name + ' added.')
    }
    return result
  }

  function confirmLink(catalogId) {
    const result = onLinkInventory(linking.id, catalogId)
    if (result.ok) setRowStatus({ id: linking.id, message: result.message || `${linking.name} linked to ${catalogItems.get(catalogId).name}.` })
    return result
  }

  function groupHeading(label, items, kind) {
    const { value } = weightSummary(items)
    return <>
      <div className="gear-heading">
        <h3 ref={node => { headings.current[kind] = node }} tabIndex={-1}>{label}</h3>
        {items.length > 0 && <span>{value}</span>}
      </div>
      {removalStatus?.kind === kind && <p className="status" role="status">{removalStatus.message}</p>}
    </>
  }

  function removeItem(item, kind) {
    const { id } = item
    const result = onRemoveInventory(id)
    if (result.ok) {
      setRemovalStatus({ kind, message: result.message || item.name + ' removed.' })
      headings.current[kind].focus()
    }
    return result
  }

  function useItem(item, recoveryId, herbal) {
    const result = onUseConsumable(item.id, recoveryId, herbal)
    setRowStatus({ id: item.id, undoItem: result.undoItem,
      message: result.message || (result.ok ? `Used ${item.name}.` : 'Consumable could not be used.') })
  }

  function inventoryRow(item, entry, kind, consumable) {
    const { id, name, weight, note, stockUnit, stockType, capacity, ammunition } = item
    const quantity = item.quantity ?? 1
    const stock = stockUnit === 'finished-dose'
      ? `${quantity} ${quantity === 1 ? 'dose' : 'doses'}`
      : `×${quantity}`
    const record = entry?.profile ?? catalogItems.get(item.catalogId)
    const { helmetBonus, avoidance, electricalBonus } = armorProtection(entry?.profile)
    const overlaps = helmetBonus && current.filter(c => c.kind === 'custom' && c.active !== false &&
      c.name?.trim().toLowerCase() !== 'matching helmet' && c.effects?.some(effect =>
        ['save.airborne', 'save.radiation', 'save.fortitude', 'save.all'].includes(effect.target) && effect.value === helmetBonus))
    const units = item.pl7Supply ? quantity + (name === 'Power pack' ? ' charges' : ' shards')
      : record?.packQuantity > 1 ? `${quantity} × ${record.packQuantity} pack` : stock
    const perItem = itemWeight(item)
    const mass = perItem == null ? quantity > 0 && 'Weight missing'
      : quantity > 1 ? `${formatWeight(perItem)} each · ${formatWeight(perItem * quantity)} total` : formatWeight(perItem * quantity)
    const stored = item.carryStatus === 'stored'
    const summary = [stored && 'Stored', item.shieldHeld && 'Shield in hand', item.carryStatus === 'worn' && 'Worn clothing', entry?.equipped && 'Equipped', item.customEquipment && 'Custom',
      item.catalogId?.startsWith('homebrew.') && 'Catalog linked', item.prototypeWeapon?.designation, item.prototypeGrenade?.designation,
      item.pl7Weapon?.designation, item.pl7Supply?.designation,
      units, mass, incompleteLoad(item) && 'Ammo weight unknown']
      .filter(Boolean).join(' · ')
    const setEquipStatus = message => setRowStatus({ id, message })
    const target = entry?.legacyId ?? item.equipment ?? `inventory-${id}`
    const action = entry?.equipped ? 'Unequip' : 'Equip'
    const equipAction = entry && onToggleEquipment && (
      <button type="button" aria-label={`${action} ${name}`} disabled={stored || equipBlocked || quantity === 0 || Boolean(entry.blocked)}
        onClick={() => {
          const result = onToggleEquipment(id, kind)
          setEquipStatus(result.message || (result.ok ? `${name} ${entry.equipped ? 'unequipped' : 'equipped'}.` : 'Equipment could not be changed.'))
        }}>
        {action}
      </button>
    )
    const treatment = consumable?.conditionAction === 'recover'
    const useAction = consumable && !treatment && onUseConsumable && (
      <button type="button" aria-label={`Use ${name}`} disabled={stored || dead || defending || quantity === 0} onClick={() => useItem(item)}>
        Use
      </button>
    )
    const row = (
      <Disclosure id={id && `gear-row-${id}`} label={name} summary={summary} actions={equipAction || useAction}>
        {entry?.equipped && (
          <button type="button" onClick={() => onNavigate('combat', `equipment-${target}`, `gear-row-${id}`)}>
            View in Combat
          </button>
        )}
        {entry?.blocked && <p>{entry.blocked}</p>}
        {entry?.fitting && <ArmorFit entry={entry} onEdit={onEditInventory} onStatus={setEquipStatus} />}
        {isShield(item) && onEditInventory && <div className="gear-form">
          <p>One hand occupied · Defense +{item.shieldProficient ? 2 : 1} · Armor penalty −1. Both stack with worn armor. Track one shield per row.</p>
          <label><input type="checkbox" name="shieldProficient" disabled={quantity !== 1} checked={!!item.shieldProficient}
            onChange={e => setEquipStatus(onEditInventory(id, { shieldProficient: e.target.checked }).message || '')} /> GM confirmed shield proficiency</label>
          <label><input type="checkbox" name="shieldHeld" checked={!!item.shieldHeld}
            disabled={stored || quantity !== 1 || equipBlocked || (!item.shieldHeld && !!heldShield(character))}
            onChange={e => setEquipStatus(onEditInventory(id, { shieldHeld: e.target.checked }).message || '')} /> Hold shield</label>
        </div>}
        {entry?.profile.progressLevel === 7 && entry.profile.stockUnit === 'armor' && onEditInventory &&
          quantity === 1 && !entry.fitting?.stripped &&
          <PrototypeArmor key={JSON.stringify(Object.entries(entry.baseProfile).sort(([a], [b]) => a.localeCompare(b)))}
            character={character} entry={entry} onEdit={onEditInventory} />}
        {electricalBonus && <p>While equipped, add +{electricalBonus} to Fortitude when taking electrical damage. Roll in Overview.</p>}
        {helmetBonus && !entry.fitting?.stripped && <div className="gear-form">
          <label><input type="checkbox" checked={item.matchingHelmet === true}
            disabled={!onEditInventory || !quantity || !!entry.blocked || equipBlocked}
            onChange={event => {
              const result = onEditInventory(id, { matchingHelmet: event.target.checked })
              setEquipStatus(result.message || (result.ok ? 'Helmet status saved.' : 'Could not save helmet status.'))
            }} /> Wear matching helmet with {name}</label>
          <small>While equipped, add +{helmetBonus} to Fortitude against radiation and airborne pathogens.
            {avoidance ? ` Roll separately for a ${avoidance}% chance to avoid exposure.` : ''} Use the hazard rolls in Overview.</small>
          {overlaps.length > 0
            ? <p role="status">Possible duplicate helmet bonus from {overlaps.map(c => c.name).join(', ')}. Check Saved conditions in Overview and turn off any duplicate before rolling.</p>
            : <small>Check Saved conditions in Overview for duplicate helmet bonuses before rolling.</small>}
          {quantity > 1 && <small>Track suits with different helmets on separate rows.</small>}
        </div>}
        {stockType && <p>Stock type: {stockTypes[stockType]}</p>}
        {consumable?.addictionChancePercent > 0 && <p>Personal addiction chance · {addictionChance(character, consumable.addictionChancePercent)}%</p>}
        {psychoticApplies(character, consumable) && <p>Psychotic · +6 Strength and Dexterity, −6 Intelligence and DR 10. Withdrawal gives −1 Strength and Dexterity.</p>}
        {reducedChemHealing(character, consumable) && <p>Glowing One · Restore ¾ of {consumable.id === 'drugs.drug.ultra-stimpack' ? 'missing HP' : 'the healing roll'}, rounded down.</p>}
        {consumable?.effect && !record && <p><DiceText>{consumable.effect}</DiceText></p>}
        {!record && !item.catalogId && !consumable?.effect && <p>{note || 'Not recorded'}</p>}
        {capacity != null && (
          <p>{item.loaded ?? '?'}/{capacity} {ammunition && `${ammunition} `}rounds loaded</p>
        )}
        <ReloadTime character={character} weapon={record ?? item} />
        {item.pl7Weapon && onReloadWeapon && <Pl7Reload character={character} item={item} onReload={onReloadWeapon} />}
        {item.apocalypse && <ApocalypseLoad character={character} item={item} onReload={onReloadWeapon} />}
        {onReloadWeapon && (item.futureLoad || eligibleWeapon(item, record)) &&
          <FutureLoad character={character} item={item} profile={record} onReload={onReloadWeapon} />}
        {stockType === 'ammunition' && name === 'Irradiated debris' && quantity > 0 && <DebrisWarning character={character} />}
        {record && <EquipmentDetails item={record} />}
        {onUsePrototype && [gaussId, plasmaId].includes(item.catalogId) &&
          <PrototypeGear character={character} armor={loadout.activeArmor} item={item} onUse={(id, outcome) => onUsePrototype(resolvePrototype, id, outcome)} />}
        {onUsePrototype && item.prototypeGrenade &&
          <GrenadeUse item={item}
            onUse={(id, outcome) => onUsePrototype(resolveGrenade, id, outcome)} />}
        {item.customEquipment && !item.apocalypse && !item.futureLoad && <div className="edit-controls">
          {onEditInventory && <button type="button" aria-haspopup="dialog"
            onClick={() => setEditor({ kind: item.stockUnit, item })}>Edit custom item</button>}
          <button type="button" onClick={() => downloadEquipment(item.customEquipment)}>Export JSON</button>
          {onLinkInventory && <button type="button" aria-haspopup="dialog"
            onClick={() => setLinking(item)}>Link to catalog</button>}
        </div>}
        {consumable?.id === 'drugs.drug.healing-powder' && onUseConsumable && <>
          <p>After a successful Treat Injury check by a Herbal Master, restore <DiceText>1d8</DiceText> HP without the penalty. Once per patient per 24 hours.</p>
          <button type="button" disabled={stored || dead || defending || !quantity || current.some(c => c.kind === 'herbal')}
            onClick={() => useItem(item, undefined, true)}>Use with Herbal Master</button>
        </>}
        {treatment && onUseConsumable && (
          treatments.length ? <form className="gear-form" onSubmit={event => {
            event.preventDefault()
            useItem(item, new FormData(event.currentTarget).get('recovery'))
          }}>
            <label>Addiction or withdrawal to treat
              <select name="recovery" defaultValue="" required>
                <option value="" disabled>Choose addiction or withdrawal</option>
                {treatments.map(condition => <option key={condition.id} value={condition.id}>{condition.name}</option>)}
              </select>
            </label>
            <button type="submit" disabled={stored || dead || defending || quantity === 0}>Use {name}</button>
          </form> : <p>Track an addiction or withdrawal before using {name}.</p>
        )}
        {onEditInventory && <InventoryEditor item={item} record={record} onEdit={onEditInventory}
          onRemove={() => removeItem(item, kind ?? (consumable ? 'consumables' : 'inventory'))} />}
        {onEditInventory && <label>Carry status
          <select aria-label={'Carry status for ' + name} value={item.carryStatus ?? 'carried'}
            disabled={entry?.equipped} onChange={event => {
              const result = onEditInventory(id, { carryStatus: event.target.value })
              setEquipStatus(result.message ?? '')
            }}>
            <option value="carried">Carried</option>
            <option value="stored">Stored elsewhere</option>
            {!entry && !item.stockType && !item.stockUnit && !item.equipment && !item.scratchArmor && !isShield(item) &&
              <option value="worn">Worn clothing</option>}
            {!item.scratchArmor && /^(backpack|mesh vest)$/i.test(name) && <option value="in-use">In use for carrying</option>}
          </select>
          {entry?.equipped && <small>Unequip before storing.</small>}
        </label>}
      </Disclosure>
    )
    return <React.Fragment key={id ?? name}>
      {row}
      {rowStatus && rowStatus.id === id && <p className="status gear-equip-status" role="status">
        {rowStatus.message}
        {rowStatus.undoItem === item && onEditInventory && <button type="button" onClick={() => {
          const result = onEditInventory(id, { quantity: quantity + 1 })
          setEquipStatus(result.message || (result.ok ? `${name} restored.` : 'Could not restore item.'))
          document.getElementById(`gear-row-${id}`)?.querySelector('summary')?.focus()
        }}>Undo</button>}
      </p>}
    </React.Fragment>
  }

  return (
    <section className="panel" aria-labelledby="section-heading">
      {onAddInventory
        ? <AddItem key={character.id} {...{ catalog, loadCatalog, onAddInventory, onNavigate, character }}
          onCustom={setEditor} feedback={addStatus} setFeedback={setAddStatus} />
        : <h2 id="section-heading" tabIndex={-1}>Gear</h2>}
      {dead && <p>Consumables are unavailable while dead. Ordinary healing cannot restore this character.</p>}
      {defending && <p>Only movement is allowed during Total Defense. Advance to the next round before equipping or using gear.</p>}
      <div className="gear-weight" aria-live="polite">
        <Total stat={character.carriedWeight} />
        {load.thresholds && <div>
          <strong>{unknown ? 'Minimum load · ' : 'Load · '}{load.label}</strong>
          <details className="gear-thresholds">
            <summary><span>Load thresholds</span></summary>
            <p>Carrying Strength {load.strength} · Light up to {load.thresholds[0]} lb · Medium up to {load.thresholds[1]} lb · Maximum {load.thresholds[2]} lb</p>
          </details>
          {load.overloaded ? <p>Over capacity. Store or drop gear before attacking.
            {load.weight <= load.thresholds[2] * 2 && ' You may stagger 5 ft as a full-round action.'}</p>
            : load.level > 0 && <p>{load.penalty} on attacks and affected skills. Maximum Dexterity bonus to Defense +{load.dexCap}.
              {load.level === 2 && ' Run up to three times speed.'}</p>}
        </div>}
        {unknown > 0 && <p>{unknown} {unknown === 1 ? 'entry is' : 'entries are'} missing weight. Expand each marked item to enter its weight.</p>}
      </div>
      {editor && <CustomEquipmentDialog {...editor} catalog={catalog} parseImport={parseEquipment}
        onSave={saveCustom} onClose={() => setEditor(null)} />}
      {linking && <LinkEquipmentDialog item={linking} catalog={catalog} onLink={confirmLink}
        onClose={linked => {
          if (linked) document.getElementById(`gear-row-${linking.id}`)?.querySelector('summary')?.focus()
          setLinking(null)
        }} />}
      {groupHeading('Weapons', loadout.weapons.map(entry => entry.item), 'weapons')}
      {loadout.weapons.length ? loadout.weapons.map(entry => inventoryRow(entry.item, entry, 'weapons')) : <p>No weapons recorded.</p>}
      {groupHeading('Armor', loadout.armor.map(entry => entry.item), 'armor')}
      {loadout.armor.length ? loadout.armor.map(entry => inventoryRow(entry.item, entry, 'armor')) : <p>No armor recorded.</p>}
      {groupHeading('Consumables', supplies.map(entry => entry.item), 'consumables')}
      {supplies.length ? supplies.map(({ item, profile }) => inventoryRow(item, null, null, profile)) : <p>No consumables recorded.</p>}
      {groupHeading('Inventory', generalInventory, 'inventory')}
      {generalInventory.length ? generalInventory.map(item => inventoryRow(item)) : <p>No other inventory recorded.</p>}
      <div className="gear-secondary">
        <Disclosure label="Trade and cargo">
          <CarrierLoad key={'cargo-' + character.id} inventory={character.inventory} />
          {onSaveTrade && <Transactions key={'trade-' + character.id} {...{ character, onRoll, recordRoll, onSaveTrade }} />}
        </Disclosure>
        <Disclosure label="Weapon tools">
          {recordRoll && <SpecialAmmunition key={'special-ammo-' + character.id} character={character} recordRoll={recordRoll} />}
          {recordRoll && <TechWeapons key={'tech-' + character.id} character={character} recordRoll={recordRoll} />}
          <SoundSuppressor key={'suppressor-' + character.id} />
        </Disclosure>
        {onAddWithdrawal && withdrawalProfiles.length > 0 && <Disclosure label="Record existing withdrawal">
          <p>Manual entry adds both an addiction and its withdrawal. Use this only for an unrecorded addiction after a missed dose. For tracked addictions, start withdrawal in Overview.</p>
          <form className="gear-form" onSubmit={event => {
            event.preventDefault()
            const result = onAddWithdrawal(new FormData(event.currentTarget).get('withdrawal'))
            setWithdrawalStatus(result.message || 'Withdrawal added to Conditions.')
            if (result.ok) event.currentTarget.reset()
          }}>
            <label>Chem
              <select name="withdrawal" defaultValue="" required>
                <option value="" disabled>Choose a chem</option>
                {withdrawalProfiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
              </select>
            </label>
            <button type="submit">Record addiction and withdrawal</button>
          </form>
        </Disclosure>}
        <p className="status gear-equip-status" role="status">{withdrawalStatus}</p>
      </div>
    </section>
  )
}
