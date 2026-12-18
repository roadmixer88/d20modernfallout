import { combatActionBlock } from './total-defense.js'

// Fallout p. 41, FALLOUT-33. Spot and disarm share a DC on all six rows.
const profiles = [
  { id: 'single-snare', name: 'Single snare', level: 8, rounds: 4, dc: 20, escape: 20, targets: 1 },
  { id: 'single-damage', name: 'Single damage', level: 8, rounds: 4, dc: 20, escape: 20, targets: 1, dice: '3d6' },
  { id: 'group-snare', name: 'Group snare', level: 8, rounds: 4, dc: 15, escape: 15, targets: 3 },
  { id: 'group-damage', name: 'Group damage', level: 8, rounds: 4, dc: 15, escape: 15, targets: 3, dice: '1d6' },
  { id: 'snare', name: 'Snare', level: 5, rounds: 2, dc: 10, escape: 10, targets: 1 },
  { id: 'damage', name: 'Damage', level: 5, rounds: 2, dc: 10, targets: 1, dice: '1d6' },
]

export const trapProfile = id => profiles.find(p => p.id === id)

export function hunterTraps(character) {
  const level = character.classes?.find(c => c.name === 'Hunter/Warrior')?.levels ?? 0
  return profiles.filter(p => level >= p.level)
}

export function trapStep(character, action, roll) {
  const traps = character.hunterTraps ?? []
  const name = action.name?.trim()
  const trap = traps.find(t => t.name === name)
  const save = hunterTraps => ({ ...character, hunterTraps })
  if (action.type === 'set') {
    if (combatActionBlock(character)) return
    if (!name || trap || !action.ready || !hunterTraps(character).some(p => p.id === action.profile)) return
    return save([...traps, { name, profile: action.profile, status: 'active' }])
  }
  if (!trap) return
  if (action.type === 'remove') return save(traps.filter(t => t !== trap))
  if (trap.status !== 'active') return
  const update = changes => save(traps.map(t => t === trap ? { ...t, ...changes } : t))
  if (action.type === 'disable') return update({ status: 'disabled' })
  const profile = trapProfile(trap.profile)
  const { count } = action
  if (!profile || action.type !== 'trigger' || !Number.isInteger(count) || count < 0 || count > profile.targets) return
  const damage = profile.dice ? Array.from({ length: count }, (_, i) =>
    roll({ label: name + ' · trap damage · target ' + (i + 1), dice: profile.dice, modifier: 0 })) : []
  return update({ status: 'triggered', count, damage })
}
