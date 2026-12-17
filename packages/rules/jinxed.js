// Fallout PDF p. 15, FALLOUT-05. Nearby exposure is declared by the player.
export function hasJinx(character, nearby = false) {
  return nearby || !!character.specialAbilities?.some(item => (item.name ?? item) === 'Jinxed')
}

export function jinxedFailure(exposed, natural) {
  return !!exposed && (natural === 1 || natural === 2)
}
