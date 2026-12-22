import { allGenders } from '../../../../packages/rules/gender.js'
import React from 'react'

export function GenderOptions({ id, benefit = false }) {
  return <datalist id={id}>
    {benefit && <option value={allGenders} />}
    {['Agender', 'Genderfluid', 'Man', 'Nonbinary', 'Woman'].map(value =>
      <option key={value} value={value} />)}
  </datalist>
}
