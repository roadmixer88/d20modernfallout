import gear from '../../rules/converted/future-player-gear-pl7-8.json' with { type: 'json' }

// Future pp. 73–74. The reviewed table includes FUTURE-36's corrected radius.
const table = gear.records.find(row => row.id.startsWith('future.table.table-3-14-'))
export const grenadeProfiles = table.rows.map(row => ({
  ...row, model: row.name, weightLb: row.weightPounds, progressLevel: 7,
}))

export function grenadeProfile(value) {
  if (value?.approved !== true || typeof value.designation !== 'string' || !value.designation.trim()) return
  return grenadeProfiles.find(row => row.model === value.model)
}
