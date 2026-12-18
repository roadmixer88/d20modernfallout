import React from 'react'
import { historicalReload } from '../../../../packages/rules/quick-reload.js'

export function ReloadTime({ character, weapon }) {
  const time = historicalReload(character, weapon)
  return time && <p>Reload · {time} · <a href="/compendium/guide-feats.html#quick-reload-with-historical-weapons"
    target="_blank" rel="noreferrer">Past p. 19</a></p>
}
