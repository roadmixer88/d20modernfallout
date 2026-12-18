import gear from '../../rules/converted/future-player-gear-pl7-8.json' with { type: 'json' }
import { types } from '../rules/future-ammo.js'

export const prototypeRounds = gear.records
  .find(record => record.id === 'future.table.table-3-13-progress-level-7-ammunition-types')
  .rows.filter(row => types.includes(row.name))
