import React, { useEffect, useState } from 'react'
import { Disclosure } from '../components/disclosure.jsx'

export function equipmentName(item) {
  return item.id === 'fallout.equipment.bolt-action-hunting-rifle'
    ? `Large ${item.name}`
    : item.name
}

export function useEquipmentCatalog(loadCatalog) {
  const [state, setState] = useState({ status: 'loading', items: [] })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!loadCatalog) return
    const controller = new AbortController()

    async function load() {
      try {
        const items = await loadCatalog(controller.signal)
        if (!controller.signal.aborted) setState({ status: 'ready', items })
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error', items: [] })
      }
    }

    load()
    return () => controller.abort()
  }, [loadCatalog, attempt])

  function retry() {
    setState({ status: 'loading', items: [] })
    setAttempt(attempt + 1)
  }

  return { ...state, retry }
}

export function EquipmentDetails({ item }) {
  const details = [
    ['Progress Level', item.progressLevel],
    ['Size', item.size],
    ['Damage', item.damage && `${item.damage} ${item.damageType}`],
    ['Critical', item.critical],
    ['Range increment', item.rangeIncrementFeet && `${item.rangeIncrementFeet} ft`],
    ['Rate of fire', item.rateOfFire],
    ['Magazine', item.magazineCapacity && `${item.magazineCapacity}-round ${item.magazineType}`],
    ['Ammunition', item.ammunition],
    ['Weight', item.weightLb != null ? `${item.weightLb} lb` : null],
    ['Price', item.price],
    ['Proficiency', item.proficiency],
    ['Defense bonus', item.equipmentBonus == null ? null : `+${item.equipmentBonus}`],
    ['Nonproficient Defense bonus', item.nonproficientBonus == null ? null : `+${item.nonproficientBonus}`],
    ['Maximum Dexterity bonus', item.maxDexBonus],
    ['Armor check penalty', item.armorPenalty],
    ['Speed', item.speedFeet == null ? null : `${item.speedFeet} ft`],
    ['Damage reduction', item.dr],
    ['Effect', item.effect],
    ['Duration', item.durationMinutes != null ? `${item.durationMinutes} minutes` : null],
    ['Addiction chance', item.addictionChancePercent != null ? `${item.addictionChancePercent}%` : null],
    ['Withdrawal', item.withdrawal],
    ['Stock sources', item.stockSources?.join(', ')],
  ]
  if (item.recipe) {
    details.push(['Recipe inputs', item.recipe.inputs.join(', ')])
    details.push(['Crafting', `DC ${item.recipe.craftDc} · ${item.recipe.setup}`])
  }

  return (
    <>
      <dl className="breakdown">
        {details.filter(([, value]) => value != null && value !== '').map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      {item.source && (
        <p className="source">{item.source.file} · PDF p. {item.source.pdfPages?.join(', ')}</p>
      )}
    </>
  )
}

export function EquipmentCatalog({ catalog, onAdd }) {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [feedback, setFeedback] = useState('')
  const items = catalog.items.filter(item => equipmentName(item).toLowerCase().includes(query.trim().toLowerCase()))
  const selected = items.find(item => item.id === selectedId)

  function add(event) {
    event.preventDefault()
    if (!selected) return

    const result = onAdd({
      catalogId: selected.id,
      name: equipmentName(selected),
      quantity: selected.magazineCapacity != null ? 1 : Number(new FormData(event.currentTarget).get('quantity')),
      stockUnit: selected.stockUnit,
      weight: selected.weightLb == null ? undefined : `${selected.weightLb} lb`,
      capacity: selected.magazineCapacity,
      ammunition: selected.ammunition,
    })
    setFeedback(result.message || (result.ok ? `Added ${equipmentName(selected)}.` : 'Could not add item.'))
    if (result.ok) event.currentTarget.reset()
  }

  return (
    <Disclosure label="Equipment catalog">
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
              <form key={selected.id} className="gear-form" onSubmit={add}>
                {selected.magazineCapacity == null && (
                  <div className="gear-fields">
                    <label>
                      {selected.stockUnit === 'finished-dose' ? 'Finished doses' : 'Quantity'}
                      <input name="quantity" type="number" min="1" step="1" defaultValue="1" required />
                    </label>
                  </div>
                )}
                <button type="submit">Add catalog item</button>
              </form>
            </>
          )}
        </>
      ) : <p role="status">No equipment is published.</p>)}
      <p className="status" role="status">{feedback}</p>
    </Disclosure>
  )
}
