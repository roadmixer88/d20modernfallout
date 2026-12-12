export function checkModifier(value) {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? value : null
  if (typeof value !== 'string' || !/^[+−-]?\d+$/.test(value.trim())) return null
  return checkModifier(Number(value.trim().replace('−', '-')))
}

export function diceFormula(expression) {
  if (typeof expression !== 'string') return null
  const match = /^(\d*)d(\d+)([+-]\d+)?$/i.exec(expression.replace(/\s/g, '').replaceAll('−', '-'))
  if (!match) return null
  const count = Number(match[1] || 1)
  const sides = Number(match[2])
  const adjustment = checkModifier(match[3] ?? 0)
  if (count < 1 || count > 100 || sides < 2 || !Number.isSafeInteger(sides * count) || adjustment === null) return null
  return { count, sides, adjustment }
}

export function rollDice(expression, modifier = 0, random = Math.random) {
  const formula = diceFormula(expression)
  const bonus = checkModifier(modifier)
  if (!formula || bonus === null) return null
  const { count, sides, adjustment } = formula
  const dice = Array.from({ length: count }, () => 1 + Math.floor(random() * sides))
  const subtotal = dice.reduce((sum, die) => sum + die, 0)
  return { dice, count, sides, adjustment, bonus, total: subtotal + adjustment + bonus }
}
