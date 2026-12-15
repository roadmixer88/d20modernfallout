import { useEffectEvent, useLayoutEffect, useState } from 'react'
import { useCatalog } from './catalog.js'
import { equipmentLoadout } from './equipment.js'
import { consumableProfiles } from './consumables.js'

export function useSheetGear({ section, character, roster, loadCatalog, refreshGear }) {
  const [gearNotice, setGearNotice] = useState('')
  const needsCatalog = ['gear', 'catalog'].includes(section) || character.inventory.some(item =>
    item.catalogId && item.stockUnit !== 'finished-dose') ||
    roster.some(record => record.inventory.some(item => item.catalogId?.startsWith('homebrew.')))
  const catalog = useCatalog(needsCatalog ? loadCatalog : undefined)

  // Apply a new catalog to the current roster, including any edits made while loading.
  const refresh = useEffectEvent(refreshGear)
  useLayoutEffect(() => {
    if (catalog.status !== 'ready') return
    const profiles = new Map(catalog.items.filter(item => item.id.startsWith('homebrew.')).map(item => [item.id, item]))
    if (!profiles.size) return
    const notices = refresh(profiles)
    if (notices.length) setGearNotice(notices.join(' '))
  }, [catalog.status, catalog.items])

  return {
    equipment: equipmentLoadout(character, catalog.items),
    consumables: consumableProfiles(catalog.items),
    catalog,
    gearNotice,
    dismissGearNotice: () => setGearNotice(''),
  }
}
