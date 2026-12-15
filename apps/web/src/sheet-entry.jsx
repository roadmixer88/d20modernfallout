import React from 'react'
import { CharacterSheet } from './pages/character-sheet.jsx'
import { SheetBrand } from './components/sheet-brand.jsx'

export function SheetEntry() {
  if (window.isSecureContext && typeof window.crypto?.randomUUID === 'function') {
    return <CharacterSheet />
  }

  return <main className="sheet">
    <SheetBrand />
    <h1>{window.isSecureContext ? 'Update your browser' : 'Open the sheet over HTTPS'}</h1>
    <p>{window.isSecureContext
      ? 'This browser cannot generate the IDs needed for new characters, notes and inventory items.'
      : 'Ask your GM for the secure link and open it directly in your browser.'}</p>
    <p>Your saved characters stay in this browser at their original address.
      Contact your GM before changing addresses so you can transfer your saves.</p>
    <a className="manual-link" href="/compendium/">Open Field Manual 2277</a>
  </main>
}
