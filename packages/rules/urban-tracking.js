// Future PDF p. 16. Leave the actual check count to the GM.
const populations = [
  [500000, 30, '3d4+1'], [100000, 25, '3d4'], [50000, 20, '2d4+1'],
  [10000, 15, '2d4'], [2000, 10, '1d4+1'], [1, 5, '1d4'],
]

export function canTrackUrban(character) {
  return character.feats?.some(f => f.id === 'future.feat.urban-tracking' || f.name === 'Urban Tracking')
}

export function urbanTracking({ population, group, hours, hidden, fast }) {
  if (![population, group, hours].every(Number.isSafeInteger) || population < 1 || group < 1 || hours < 0) return null
  const [, base, dice] = populations.find(([minimum]) => population >= minimum)
  const dc = base - Math.floor(group / 3) + Math.floor(hours / 24) + (hidden ? 5 : 0)
  return { dc, dice, base, modifier: fast ? -5 : 0, minutes: fast ? 30 : 60 }
}
