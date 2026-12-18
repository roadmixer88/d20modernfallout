import { featCount } from './passives.js'

// Core PDF pp. 87, 136. The player confirms the feed and prepared loader.
export function reloadGuidance(character, weapon) {
  const quick = featCount(character, 'Quick Reload') > 0
  const ready = quick ? 'free action' : 'move action'
  const loose = quick ? 'move action' : 'full-round action'
  if (typeof weapon.magazineType !== 'string') return
  switch (weapon.magazineType.toLowerCase()) {
    case 'internal': return 'Internal magazine · ' + loose
    case 'box': return 'Filled box magazine · ' + ready
    case 'cylinder': return 'Speed loader · ' + ready + '. Without a speed loader · ' + loose
  }
}

// Past p. 19 gives specific reload times for these weapons. Match the
// family or table names exactly so ammunition and accessories don't qualify.
const earlyFirearms = new Set([
  'wheel lock', 'matchlock', 'snaplock', 'blunderbuss',
  'wheel lock horse pistol', 'wheel lock belt pistol', 'wheel lock musket', 'wheel lock carbine',
  'matchlock arquebus', 'matchlock musket', 'matchlock caliver',
  'snaplock pistol', 'snaplock musket', 'blunderbuss pistol', 'blunderbuss musket',
])

export function historicalReload(character, weapon) {
  if (weapon.stockType || (weapon.stockUnit && weapon.stockUnit !== 'weapon') ||
      weapon.attackType === 'Melee' || weapon.kind === 'melee') return
  const name = weapon.name?.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^wheel-?lock\b/, 'wheel lock')
  const times = name === 'crossbow' || name === 'crossbow (simple)' ? ['move action', 'free action']
    : name === 'heavy crossbow' ? ['full-round action', 'move action']
    : earlyFirearms.has(name) ? ['two full-round actions', 'one full-round action'] : null
  if (!times) return
  return featCount(character, 'Quick Reload') ? times[1] + ' with Quick Reload (normally ' + times[0] + ')' : times[0]
}
