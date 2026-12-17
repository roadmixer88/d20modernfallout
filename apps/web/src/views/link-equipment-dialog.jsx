import React, { useState } from 'react'
import { equipmentNameKey } from '../../../../packages/compendium/custom-equipment.js'
import { canLinkEquipment, linkEquipment } from '../character-inventory.js'
import { OptionDialog } from '../components/option-dialog.jsx'
import './link-equipment-dialog.css'

const fields = {
  name: 'Name', weightLb: 'Weight (lb)', proficiency: 'Proficiency feat',
  attackType: 'Attack type', damage: 'Damage', damageType: 'Damage type', critical: 'Critical threat',
  size: 'Size', weaponGroup: 'Weapon group', rangeIncrementFeet: 'Range increment (ft)', magazineCapacity: 'Magazine capacity',
  ammunition: 'Ammunition', magazineType: 'Magazine type', rateOfFire: 'Rate of fire', action: 'Action',
  category: 'Armor category', type: 'Armor type', equipmentBonus: 'Defense bonus',
  nonproficientBonus: 'Nonproficient Defense bonus', dr: 'Damage reduction', maxDexBonus: 'Maximum Dexterity bonus',
  armorPenalty: 'Armor check penalty', speedFeet: 'Speed (ft)', strengthBonus: 'Proficient Strength bonus',
  moveSilentlyPenalty: 'Move Silently penalty', price: 'Price', progressLevel: 'Progress level',
  special: 'Special', description: 'Description',
}

function Comparison({ item, profile, linked }) {
  const current = item.customEquipment
  const loaded = linked.loaded ?? 0
  return <>
    <p>Linking replaces your custom definition with the published item and follows future catalog updates.
      Your quantity ({item.quantity}) and equipped status stay the same. To keep a backup, cancel and export JSON first.</p>
    {profile.weightLb == null && linked.weight && <p>The catalog has no weight. You’ll keep your local weight of {linked.weight}.</p>}
    {item.loaded > loaded && <p role="alert" className="creation-error">
      Loaded rounds will decrease from {item.loaded} to {loaded} to fit the published capacity.
    </p>}
    <table aria-label="Equipment comparison">
      <thead><tr><th scope="col">Stat</th><th scope="col">Custom</th><th scope="col">Published</th></tr></thead>
      <tbody>
        {Object.entries(fields).map(([key, label]) => {
          if (key !== 'weightLb' && current[key] == null && profile[key] == null) return null
          const empty = key === 'weightLb' ? 'Unknown' : key === 'maxDexBonus' ? 'Uncapped' : '—'
          return <tr key={key}>
            <th scope="row">{label}</th>
            <td>{current[key] ?? empty}</td>
            <td className={current[key] !== profile[key] ? 'changed' : undefined}>{profile[key] ?? empty}</td>
          </tr>
        })}
      </tbody>
    </table>
  </>
}

export function LinkEquipmentDialog({ item, catalog, onLink, onClose }) {
  const [selection, setSelection] = useState(null)
  const [error, setError] = useState('')
  const choices = catalog.status === 'ready'
    ? catalog.items.filter(profile => canLinkEquipment(item, profile)).sort((a, b) => a.name.localeCompare(b.name))
    : []
  const byName = new Map()
  for (const choice of choices) {
    const key = equipmentNameKey(choice.name)
    byName.set(key, byName.has(key) ? null : choice)
  }
  const suggested = byName.get(equipmentNameKey(item.name))
  const profile = selection == null ? suggested : choices.find(entry => entry.id === selection)
  const linked = profile && linkEquipment(item, profile)

  function confirm(finish) {
    if (!linked) return
    const result = onLink(profile.id)
    if (result.ok) finish()
    else setError(result.message || 'Could not link this item.')
  }

  return <OptionDialog title={`Link ${item.name} to catalog`} onFinish={onClose}>
    {finish => <>
      <div className="link-equipment">
        {catalog.status === 'loading' && <p role="status">Loading equipment catalog…</p>}
        {catalog.status === 'error' && <p role="alert">Equipment catalog unavailable. Retry to check published items.</p>}
        {catalog.status === 'ready' && !choices.length && <p role="status">
          No compatible GM-approved {item.stockUnit === 'weapon' ? 'weapons' : 'armor'} found. Refresh after the GM publishes your item.
        </p>}
        {choices.length > 0 && <>
          <label>Published {item.stockUnit}
            <select value={profile?.id ?? ''} onChange={event => {
              setSelection(event.target.value)
              setError('')
            }}>
              <option value="">Choose an item</option>
              {choices.map(entry => <option key={entry.id} value={entry.id}>
                {byName.get(equipmentNameKey(entry.name)) ? entry.name : `${entry.name} · ${entry.id}`}
              </option>)}
            </select>
          </label>
          <p className="status" role="status">
            {profile && profile === suggested && 'Suggested by name. '}
            {profile ? profile.id : 'Choose the published entry, even if the GM renamed it.'}
          </p>
          {linked && <Comparison item={item} profile={profile} linked={linked} />}
        </>}
      </div>
      <div className="link-equipment-actions">
        {error && <p role="alert" className="creation-error">{error}</p>}
        <button type="button" disabled={catalog.status === 'loading'} onClick={() => {
          setError('')
          catalog.retry()
        }}>{catalog.status === 'error' ? 'Retry catalog' : 'Refresh catalog'}</button>
        <button type="button" className="creation-primary" disabled={!linked} onClick={() => confirm(finish)}>Confirm link</button>
      </div>
    </>}
  </OptionDialog>
}
