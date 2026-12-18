import tech from '../../rules/converted/future-tech-player-advanced-gear.json' with { type: 'json' }

// Future Tech pp. 20–21, Tables 1–7 and 1–9, FUTURE-23.
const rows = prefix => tech.records.find(r => r.id.startsWith('future-tech.table.' + prefix)).rows
export const needles = rows('table-1-7-').filter(row => row.weapon.startsWith('Needle '))
export const nano = rows('table-1-9-')[0]
export const materials = rows('nanoround-programming-settings')
