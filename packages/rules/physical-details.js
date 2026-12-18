import vital from '../../rules/converted/core-vital-statistics.json' with { type: 'json' }

const bands = vital.records.find(row => row.id === 'core.table.aging-effects').rows
export const builds = vital.records.find(row => row.id === 'core.table.height-and-weight').rows

// FUTURE-88. A preview only. Child penalties end at young adulthood.
export function humanAge(age) {
  if (!Number.isSafeInteger(age)) return
  const band = bands.find(row => row.ageMin <= age && (row.ageMax == null || age <= row.ageMax))
  if (!band) return
  const adjustments = { ...band.adjustments }
  for (const earlier of bands.filter(row => row.ageMin >= 40 && row.ageMin < band.ageMin)) {
    for (const key of Object.keys(adjustments)) adjustments[key] += earlier.adjustments[key]
  }
  return { category: band.category, adjustments }
}

// Core Table 1-11, PDF p. 37. Reuse the height roll for weight.
export function humanBuild(gender, height, multiplier) {
  const row = builds.find(entry => entry.gender === gender)
  if (!row || !Number.isInteger(height) || height < 2 || height > 20 ||
      !Number.isInteger(multiplier) || multiplier < 2 || multiplier > 8) return
  return { inches: row.baseHeightIn + height, pounds: row.baseWeightLb + height * multiplier }
}
