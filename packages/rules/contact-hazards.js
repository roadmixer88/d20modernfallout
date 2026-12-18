// Core PDF p. 216, tables 7-12 and 7-13. Apocalypse pp. 39–55.
export const acids = ['Mild', 'Potent', 'Concentrated']
export const shocks = [
  ['Jolt', 1, 3, 10],
  ['Low', 2, 6, 15],
  ['Medium', 4, 6, 15],
  ['High', 8, 6, 20],
]

export function canPredictRain(character) {
  return character.skills?.some(skill => skill.name === 'Survival' && skill.ranks >= 5)
}

export function contactPreview(character, { hazard, level, immersion, insulated, save, roll, spot, covered, later }) {
  if (hazard === 'Acid') return (level + 1) + (immersion ? 'd10' : 'd6') + ' damage per round'
  if (hazard === 'Electricity') {
    const [, count, sides, dc] = shocks[level]
    const base = count + 'd' + sides + ' damage · Fortitude DC ' + dc
    if (!save) return base
    if (save === 'pass' && insulated) return base + ' · No damage'
    const damage = Number(roll)
    if (!Number.isInteger(damage) || damage < count || damage > count * sides)
      return base + ' · Enter damage from ' + count + ' to ' + count * sides
    return base + ' · Apply ' + (save === 'pass' ? Math.floor(damage / 2) : damage) + ' damage'
  }
  const trained = canPredictRain(character)
  const total = Number(spot)
  const warning = !trained ? 'Need 5 Survival ranks to predict rain' :
    !spot || !Number.isSafeInteger(total) ? 'Enter a whole Spot total against DC 10' :
    total < 10 ? 'No warning' : (20 + 2 * (total - 10)) + ' minutes of warning'
  return warning + ' · ' + (covered || !later ? 'No damage' : '1d3−1 damage this round, minimum 0')
}
