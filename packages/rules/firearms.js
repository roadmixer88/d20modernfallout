import { discharge } from './apocalypse-load.js'

// Core pp. 80–82, 149–150. Aimed burst, area fire and Fallout suppression
// spend ammunition differently. A spare magazine is never a loaded round.
export function firePlan(item, rates, has, choices, modes) {
  if (rates.includes('A')) {
    if (!has('Burst Fire')) modes.push('Burst without feat')
    modes.push('Autofire')
    if (has('Strafe')) modes.push('Strafe')
    modes.push('Automatic suppression')
  }
  if (rates.includes('S')) modes.push('Semiautomatic suppression')
  if (/\bOICW\b/i.test(item.name)) modes.push('Two-round burst')
  const mode = choices.item === item.id && modes.includes(choices.mode) ? choices.mode : ''
  const area = mode === 'Autofire' || mode === 'Strafe'
  const suppress = mode.endsWith('suppression')
  const burst = mode === 'Burst Fire' || mode === 'Burst without feat'
  const shot = {
    id: item.inventoryId, mode, area, suppress, burst,
    rounds: area || mode === 'Automatic suppression' ? 10 : mode === 'Semiautomatic suppression' ? 5
      : burst ? (item.burstSize === 3 || choices.threeRound === item.id ? 3 : 5)
        : ['Double Tap', 'Two-round burst'].includes(mode) ? 2 : 1,
  }
  if (area) shot.effect = (mode === 'Strafe' ? '5 × 20' : '10 × 10') + ' ft · Defense 10 · Reflex DC 15 negates damage per target.'
  if (suppress) shot.effect = (mode === 'Automatic suppression' ? '10 × 10 ft · Will DC 20' : 'One opponent · Will DC 15') +
    '. On failure the target cannot leave their location next turn. Robots and beasts with INT 3 or less are exempt.'
  return shot
}

export function remainingRounds(hero, shot) {
  if (!shot?.id) return
  const item = hero.inventory?.find(row => row.id === shot.id)
  if (!item || item.quantity === 0 || item.carryStatus === 'stored') return 0
  return Number.isSafeInteger(item.loaded) ? item.loaded : undefined
}

export function fireWeapon(hero, shot) {
  if (!shot) return hero
  const loaded = remainingRounds(hero, shot)
  if (loaded < shot.rounds) return null
  if (loaded === undefined) return hero
  return { ...hero, inventory: hero.inventory.map(item => {
    if (item.id !== shot.id) return item
    if (item.apocalypse) return discharge(item)
    const next = { ...item, loaded: loaded - shot.rounds }
    if (!next.loaded) {
      delete next.futureLoad
      delete next.pl7SourceId
    }
    return next
  }) }
}
