import { getAbilityCheck } from './ability-check.js'

// Core PDF pp. 214–215, Future PDF pp. 84–85. CORE-32, FUTURE-52/53.
// Each independent preview advances only when the player confirms the result.
export const freshExposure = { elapsed: 0, streak: 0, stage: 0 }

export function exposureCheck(mode, state, character, armor) {
  const { elapsed, stage } = state
  const pressure = mode === 'vacuum' && elapsed >= 2
  if (stage) return { pressure, stage }
  if (mode === 'air') return { dc: 15 }
  if (mode === 'smoke') return { dc: 10 + elapsed }
  if (mode === 'vacuum') return { dc: 15 + elapsed, pressure }
  const con = getAbilityCheck(character, 'CON', armor).effectiveScore
  if (!Number.isSafeInteger(con) || con < 1) return {}
  return elapsed < con ? { remaining: con - elapsed } : { dc: 10 + elapsed - con }
}

export function advanceExposure(mode, state, passed) {
  const elapsed = state.elapsed + 1
  if (mode === 'air') return { ...state, elapsed, fatigued: state.fatigued || !passed }
  if (mode === 'smoke') return { ...state, elapsed, streak: passed ? 0 : state.streak + 1 }
  return { ...state, elapsed, stage: state.stage ? Math.min(state.stage + 1, 4) : passed ? 0 : 1 }
}
