// Core PDF pp. 129–130, Table 5-1. Each creature uses its own size.
export const creatureSizes = ['Colossal', 'Gargantuan', 'Huge', 'Large', 'Medium-size', 'Small', 'Tiny', 'Diminutive', 'Fine']
const modifiers = [-8, -4, -2, -1, 0, 1, 2, 4, 8]

export function sizePreview(size, value) {
  const modifier = modifiers[creatureSizes.indexOf(size)]
  const base = value === '' ? NaN : Number(value)
  const total = base + modifier
  return { modifier, total: Number.isSafeInteger(base) && Number.isSafeInteger(total) ? total : null }
}
