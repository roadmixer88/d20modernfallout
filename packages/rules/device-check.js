import { checkModifier } from './dice.js'

// Core PDF pp. 59–60, 117–119 and Future p. 11. CORE-26.
// A GM selects the task, approves tools and keeps the actual check secret.
export const deviceTasks = {
  lock: 'Keyed mechanical lock', vehicle: 'Vehicle lock', security: 'Security device',
  trap: 'Simple mechanical trap', sabotage: 'Simple sabotage',
  steel: 'Steel handcuffs', ties: 'Zip-tie handcuffs',
  robot: 'Robot', external: 'External cybernetic attachment',
}
export const qualities = ['Cheap', 'Average', 'High quality', 'High security', 'Ultrahigh security']
const locks = [20, 25, 30, 40, 50]
const security = [20, 25, 30, 35, 40]

export function deviceCheck({ task, quality, tools, conceal, complex, reached, pinned, dex }, totals, trained) {
  const lock = task === 'lock' || task === 'vehicle'
  const system = task === 'security'
  const advanced = task === 'robot' || task === 'external'
  const hidden = system && conceal
  const auto = task === 'lock' && tools === 'release' && quality < 2
  if (task === 'ties') return { message: 'Disable Device and Escape Artist automatically fail.' }
  if (auto) return { message: 'Lock release gun opens this keyed lock automatically. No check.' }
  if (advanced && !pinned) return { message: 'Pin the robot or wearer first.' }
  if (system && !reached) return { message: 'Confirm access to the device first.' }
  if (hidden && tools !== 'kit') return { message: 'Concealing tampering requires the electrical tool kit.' }

  const dc = lock ? locks[quality] : system ? security[quality] + (hidden ? 10 : 0)
    : advanced ? 30 : task === 'steel' ? 25 : 10
  const time = hidden ? '10 minutes' : (lock || system || task === 'steel') && complex ? '2d4 rounds' : '1 full round'
  const check = dex ? totals.precision : totals.check
  const base = checkModifier(check?.total)
  const penalty = tools === 'kit' ? 0 : -4
  const modifier = trained && base != null ? base + penalty : null
  return { dc, time, modifier, penalty, take20: (lock || system) && !hidden }
}
