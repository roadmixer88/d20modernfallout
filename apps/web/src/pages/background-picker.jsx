import React from 'react'
import { backgroundOptions } from '../background-options.js'
import { backgroundChange } from '../species-change.js'
import { OriginPicker } from './origin-picker.jsx'

const options = backgroundOptions()

export function backgroundSummary(draft, context) {
  const current = options.find(option => option.name === draft.background)
  if (!current) return 'Choose a background to see its benefits and restrictions.'
  if (current.name === 'Reaver') {
    const grant = context.purchases.find(skill => skill.ability === 'INT' && skill.grantedRanks)
    if (grant) return grant.grantedRanks + ' ' + grant.name + ' ranks'
  }
  return current.summary
}

export function BackgroundPicker({ draft, context, update }) {
  const current = options.find(option => option.name === draft.background)
  return <OriginPicker field="background" label="Human background" options={options} current={current} update={update}
    summary={backgroundSummary(draft, context)}
    description="Compare starting benefits. Expand a background for restrictions and equipment."
    preview={name => backgroundChange(draft, context, name)} />
}
