import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { CatalogBrowser, ReferenceText } from './catalog-browser.jsx'
import { equipmentName } from '../../../../packages/compendium/custom-equipment.js'
import { gaussId, plasmaId } from '../../../../packages/rules/prototype-gear.js'

export { equipmentName }

function equipmentFields(item) {
  const details = [
    ['Progress Level', item.progressLevel],
    ['Armor category', item.category],
    ['Armor type', item.type],
    ['Proficient Strength bonus', item.strengthBonus ? `+${item.strengthBonus}` : null],
    ['Move Silently penalty', item.moveSilentlyPenalty || null],
    ['Action', item.action],
    ['Size', item.size],
    ['Damage', [item.damage, item.damageType].filter(Boolean).join(' ')],
    ['Special', item.special],
    ['Target', item.target],
    ['Area', item.areaFeet != null ? `${item.areaFeet} ft` : null],
    ['Reflex DC', item.reflexDC],
    ['Pack quantity', item.packQuantity],
    ['Critical', item.critical],
    ['Weapon group', item.weaponGroup],
    ['Range increment', item.rangeIncrementFeet && `${item.rangeIncrementFeet} ft`],
    ['Rate of fire', item.rateOfFire],
    ['Magazine', item.magazineCapacity && `${item.magazineCapacity}-round ${item.magazineType ?? ''}`],
    ['Ammunition', item.ammunition],
    ['Weight', item.weightLb != null ? `${item.weightLb} lb` : null],
    ['Price', item.price],
    ['Proficiency', item.proficiency],
    ['Defense bonus', item.equipmentBonus == null ? null : `+${item.equipmentBonus}`],
    ['Nonproficient Defense bonus', item.nonproficientBonus == null ? null : `+${item.nonproficientBonus}`],
    ['Maximum Dexterity bonus', item.maxDexBonus],
    [item.category === 'powered' ? 'Proficient armor check penalty' : 'Armor check penalty', item.armorPenalty],
    ['Without powered armor proficiency', item.category === 'powered'
      ? 'No Strength bonus. Apply −4 to Strength and Dexterity, and a flat −4 penalty to attacks and movement-related skill checks. See FALLOUT-35, Fallout d20 Rules.pdf, pp. 17, 75.'
      : null],
    ['Speed', item.speedFeet == null ? null : `${item.speedFeet} ft`],
    ['Damage reduction', item.dr],
    ['Effect', item.effect],
    ['Duration', item.durationMinutes != null ? `${item.durationMinutes} minutes` : null],
    ['Addiction chance', item.addictionChancePercent != null ? `${item.addictionChancePercent}%` : null],
    ['Chem family', item.families?.join(', ') || item.family],
    ['Reuse interval', item.reuseIntervalHours != null ? `${item.reuseIntervalHours} hours` : null],
    ['Withdrawal', item.withdrawal],
    ['Crash', item.crash?.description],
    ['Repeat use', item.repeatUse],
    ['Stock sources', item.stockSources?.join(', ')],
  ]
  if (item.recipe) {
    details.push(['Recipe inputs', item.recipe.inputs.join(', ')])
    details.push(['Crafting', `DC ${item.recipe.craftDc} · ${item.recipe.setup}`])
  }

  return details.filter(([, value]) => value != null && value !== '')
}

export function EquipmentDetails({ item }) {
  return (
    <>
      {item.description && <p><DiceText>{item.description}</DiceText></p>}
      {item.conditionAction === 'tracking-only' && <p>Use removes one dose. Resolve its effects manually.</p>}
      {item.entries && <ReferenceText item={item} />}
      <dl className="breakdown">
        {equipmentFields(item).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd><DiceText>{value}</DiceText></dd></div>
        ))}
      </dl>
      {item.source && (
        <p className="source">
          {item.source.file}
          {item.source.pdfPages?.length > 0 && ` · PDF p${item.source.pdfPages.length > 1 ? 'p' : ''}. ${item.source.pdfPages.join(', ')}`}
          {item.source.section && <><br />{item.source.section}</>}
        </p>
      )}
      {item.recipe?.source?.pdfPages?.length > 0 && (
        <p className="source">Recipe · {item.recipe.source.file} · PDF p. {item.recipe.source.pdfPages.join(', ')}</p>
      )}
    </>
  )
}

export function EquipmentCatalog({ catalog, onAdd }) {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const items = catalog.items.filter(item => item.stockUnit !== 'reference' && equipmentName(item).toLowerCase().includes(query.trim().toLowerCase()))
  const selected = items.find(item => item.id === selectedId)

  return (
    <section className="gear-catalog" aria-label="Equipment catalog">
      {catalog.status === 'loading' && <p role="status">Loading equipment catalog…</p>}
      {catalog.status === 'error' && (
        <>
          <p role="status">Equipment catalog unavailable.</p>
          <button type="button" onClick={catalog.retry}>Retry catalog</button>
        </>
      )}
      {catalog.status === 'ready' && (catalog.items.length ? (
        <>
          <div className="gear-fields">
            <label>
              Search equipment
              <input type="search" value={query} onChange={event => {
                setQuery(event.target.value)
                setSelectedId('')
              }} />
            </label>
            {items.length > 0 && (
              <label>
                Catalog item
                <select value={selectedId} onChange={event => setSelectedId(event.target.value)}>
                  <option value="">Select an item</option>
                  {items.map(item => <option key={item.id} value={item.id}>{equipmentName(item)}</option>)}
                </select>
              </label>
            )}
          </div>
          {!items.length && <p role="status">No catalog items match your search.</p>}
          {selected && (
            <>
              <h3>{equipmentName(selected)}</h3>
              <EquipmentDetails item={selected} />
              <AddEquipment selected={selected} key={selected.id} onAdd={onAdd} />
            </>
          )}
        </>
      ) : <p role="status">No equipment is published.</p>)}
    </section>
  )
}

function AddEquipment({ selected, onAdd, onNavigate }) {
  const [feedback, setFeedback] = useState('')

  if (selected.stockUnit === 'reference') return null

  function add(event) {
    event.preventDefault()

    const result = onAdd({
      catalogId: selected.id,
      name: equipmentName(selected),
      quantity: selected.magazineCapacity != null ? 1 : Number(new FormData(event.currentTarget).get('quantity')),
      stockUnit: selected.stockUnit,
      weight: selected.weightLb == null ? undefined : `${selected.weightLb} lb`,
      capacity: selected.magazineCapacity,
      ammunition: selected.ammunition,
    })
    setFeedback(result.message || (result.ok ? `Added ${equipmentName(selected)} to Gear.` : 'Could not add item.'))
    if (result.ok) event.currentTarget.reset()
  }

  return (
    <form className="gear-form" onSubmit={add}>
      {selected.magazineCapacity == null && (
        <div className="gear-fields">
          <label>
            {selected.stockUnit === 'finished-dose' ? 'Finished doses' : selected.packQuantity > 1 ? 'Packs' : 'Quantity'}
            <input name="quantity" type="number" min="1" step="1" defaultValue="1" required />
          </label>
        </div>
      )}
      <button type="submit">{onNavigate ? 'Add to Gear' : 'Add catalog item'}</button>
      {onNavigate && <button type="button" onClick={() => onNavigate('gear')}>View Gear</button>}
      <p className="status" role="status">{feedback}</p>
    </form>
  )
}

const category = item => item.kind[0].toUpperCase() + item.kind.slice(1)
const filters = [
  { label: 'Category', value: category },
  { label: 'Gear', value: item => item.stockUnit === 'reference' ? 'Reference only' : 'Can add' },
  { label: 'Progress Level', value: item => item.progressLevel != null ? `PL ${item.progressLevel}` : '' },
]

function equipmentSubtitle(item) {
  const summary = [category(item)]
  if (item.kind === 'armor') summary.push(item.category, `Defense +${item.equipmentBonus}`, `DR ${item.dr}`)
  if (item.kind === 'chem') summary.push('Finished dose')
  if (item.damage) summary.push(item.damage)
  if (item.packQuantity > 1) summary.push(`Pack of ${item.packQuantity}`)
  if (item.ammunition) summary.push(item.ammunition)
  if (item.progressLevel != null) summary.push(`PL ${item.progressLevel}`)
  if (item.stockUnit === 'reference') summary.push('Reference only')
  return summary.join(' · ')
}

function searchText(item) {
  return [item.source?.file, item.description, ...equipmentFields(item).map(([, value]) => value)].join(' ')
}

function gearHint(item) {
  if (item.stockUnit === 'reference') return 'Reference only · Check campaign access with the GM'
  if (item.stockUnit === 'finished-dose') return item.conditionAction === 'tracking-only'
    ? 'Finished doses · Resolve effects manually' : 'Finished doses only'
  if (item.id === gaussId) return 'One unloaded rifle per row · Resolve hits in Gear'
  if (item.id === plasmaId) return 'Resolve each burst in Gear'
  if (item.stockUnit === 'item') return 'Inventory only · Resolve special rules manually'
  return item.magazineCapacity != null ? 'One unloaded item per row' : 'Equip separately in Gear'
}

export function Catalog({ equipment, onAddInventory, onNavigate, character }) {
  return (
    <CatalogBrowser catalog={equipment.catalog} title="Equipment catalog" noun="equipment"
      filters={filters} name={equipmentName} subtitle={equipmentSubtitle} searchText={searchText}
      detail={item => <>
        <p className="status">{category(item)} · {character.name} · {gearHint(item)}</p>
        <AddEquipment selected={item} onAdd={onAddInventory} onNavigate={onNavigate} />
        <EquipmentDetails item={item} />
      </>} />
  )
}
