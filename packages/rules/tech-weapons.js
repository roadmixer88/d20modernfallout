import { featCount } from './passives.js'

// Future Tech pp. 19–22. These calculations take confirmed table outcomes.
// The caller owns inventory, elapsed time and the affected creature.
export const techWeapons = {
  battery: 'Zero-point energy battery',
  cestus: 'Power cestus',
  render: 'Render rifle',
  antitank: 'Light antitank pistol',
  grav: 'Grav-glob gun',
}

function whole(value, minimum = 0) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) >= minimum
}

export function techPlan(character, draft) {
  const { model, designation, approved, hit, save } = draft
  if (!designation?.trim() || approved !== true) return
  switch (model) {
    case 'battery': {
      if (!draft.pack || !whole(draft.capacity, 1) || !whole(draft.purchase)) return
      const capacity = Number(draft.capacity) * 6
      const purchase = Number(draft.purchase) + 4
      if (Number.isSafeInteger(capacity) && Number.isSafeInteger(purchase)) return { capacity, purchase }
      return
    }
    case 'cestus':
      if (hit && (featCount(character, 'Brawl') || featCount(character, 'Combat Martial Arts'))) return { dice: '2d4' }
      return
    case 'render':
      if (hit && save === 'passed') return { constitution: 0 }
      if (hit && save === 'failed') return { dice: '1d4' }
      return
    case 'antitank':
      if (!hit || !draft.extended || !draft.distance?.trim() || !Number.isFinite(Number(draft.distance)) || Number(draft.distance) < 0) return
      if (Number(draft.distance) < 20) return { armed: false }
      if (draft.object && !whole(draft.hardness)) return
      return { armed: true, dice: '10d6', hardness: draft.object ? Math.max(0, Number(draft.hardness) - 10) : null }
    case 'grav': {
      if (!hit || !whole(draft.rounds)) return
      const weight = 2 ** Math.min(Number(draft.rounds), 4)
      if (!draft.critical) return { weight }
      if (save === 'failed' || save === 'passed') return { weight, immobilized: save === 'failed' }
    }
  }
}

export function techDamage(model, total) {
  if (model === 'antitank') return { total, half: Math.floor(total / 2) }
  return { total }
}
