import gear from '../../rules/converted/future-player-gear-pl7-8.json' with { type: 'json' }

// Future PDF pp. 73–74, Tables 3-11 and 3-12. Only an explicit local
// acquisition can issue a prototype. Never recognize legacy gear by name.
const names = ['Concussion rifle', 'Concussion rod', 'Gravity snare']
const tables = gear.records.filter(row => /^future\.table\.table-3-1[12]-/.test(row.id))
export const gravityWeapons = tables.flatMap(table => table.rows.filter(row => names.includes(row.name)).map(row => {
  const melee = row.name === 'Concussion rod'
  const snare = row.name === 'Gravity snare'
  return {
    ...row, model: row.name, stockUnit: 'weapon', progressLevel: 7, weightLb: row.weightPounds,
    kind: melee ? 'melee' : 'firearm', attackType: melee ? 'Melee' : 'Ranged',
    proficiency: melee ? 'Simple Weapons Proficiency' : 'Personal Firearms Proficiency',
    weaponGroup: melee ? undefined : 'longarm', damage: snare ? undefined : row.damage.split(' ')[0],
    source: 'Future pp. 73–74',
  }
}))

export function gravityProfile(value) {
  if (value?.approved !== true || typeof value.designation !== 'string' || !value.designation.trim()) return
  return gravityWeapons.find(row => row.model === value.model)
}
