import React, { useEffect, useState } from 'react'
import { sections } from '../sample.js'

export const screenLoaders = {
  creation: async () => (await import('./character-creation.jsx')).CharacterCreation,
  rules: async () => (await import('../views/rules-compendium.jsx')).RulesCompendium,
  campaign: async () => (await import('../views/campaign.jsx')).Campaign,
  gear: async () => (await import('../views/gear.jsx')).Gear,
  catalog: async () => (await import('../views/equipment-catalog.jsx')).Catalog,
  progression: async () => (await import('../views/progression.jsx')).Progression,
  skills: async () => (await import('../views/skills.jsx')).Skills,
  combat: async () => (await import('../views/combat.jsx')).Combat,
}

export function PendingScreen({ name, setScreens, onCancel }) {
  const [failed, setFailed] = useState(false)
  const label = sections[name] ?? 'character creation'

  useEffect(() => {
    if (failed) return
    let current = true
    screenLoaders[name]().then(View => {
      if (current) setScreens(previous => ({ ...previous, [name]: View }))
    }, () => {
      if (current) setFailed(true)
    })
    return () => { current = false }
  }, [name, failed, setScreens])

  return <section className="panel screen-pending">
    {failed ? <>
      <p role="alert">Could not load {label}. Check your connection and try again.</p>
      <button type="button" autoFocus onClick={() => setFailed(false)}>Retry</button>
    </> : <p role="status">Loading {label}…</p>}
    {onCancel && <button type="button" onClick={onCancel}>Cancel creation</button>}
  </section>
}
