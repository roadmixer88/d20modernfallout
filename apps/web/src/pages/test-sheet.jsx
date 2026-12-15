import React from 'react'
import { CharacterSheet as Sheet } from './character-sheet.jsx'
import { screenLoaders } from './screens.jsx'

// Synchronous interaction suites start with every screen already downloaded.
// The loading suite mounts the production sheet directly with an empty cache.
const screens = Object.fromEntries(await Promise.all(
  Object.entries(screenLoaders).map(async ([name, load]) => [name, await load()]),
))

export function CharacterSheet(props) {
  return <Sheet {...props} initialScreens={screens} />
}
