import React from 'react'

export function SheetBrand({ showManual = false }) {
  return <div className="sheet-brand">
    <div>
      <p className="brand">d20 Modern Fallout</p>
      {showManual && <a className="manual-link" href="/compendium/" target="_blank" rel="noopener">Rules compendium ↗</a>}
    </div>
    <appearance-picker />
  </div>
}
