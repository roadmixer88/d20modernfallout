// Core PDF p. 214. Staff use their own modifier instead of hero bonuses.
export function resourceCheck(facility, personnel, input) {
  const modifier = personnel ? facility.modifier : facility.bonus
  const time = personnel ? facility.time : 'As skill'
  const value = Number(input)
  const valid = input.trim() !== '' && Number.isSafeInteger(value) && Number.isSafeInteger(value + modifier) &&
    (!personnel || (value >= 1 && value <= 20))
  return { modifier, time, total: valid ? value + modifier : null }
}
