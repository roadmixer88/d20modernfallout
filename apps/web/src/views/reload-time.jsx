import React from 'react'
import { historicalReload, reloadGuidance } from '../../../../packages/rules/quick-reload.js'

export function ReloadTime({ character, weapon }) {
  const time = historicalReload(character, weapon)
  if (!time) {
    const guidance = reloadGuidance(character, weapon)
    return guidance && <p>Reload · {guidance}. Check weapon exceptions and provocation. Core pp. 87, 136.</p>
  }
  return time && <p>Reload · {time} · <a href="/compendium/guide-feats.html#quick-reload-with-historical-weapons"
    target="_blank" rel="noreferrer">Past p. 19</a></p>
}
