// Past pp. 19–20. Keep only the two lookups in the deferred Progression view.
// explorer-workflows.test.jsx compares every value with the converted tables.
export const leaderAttributes = [
  ['Fair and generous', 1],
  ['Displays special power', 1],
  ['Well-publicized failure', -1],
  ['Aloof or cruel', -1],
  ['Unsurpassed megalomania', 3],
  ['Secret base', 2],
  ['Moves around frequently', -1],
  ['Provides uniforms', 1],
].map(([attribute, modifier]) => ({ attribute, modifier }))

// First row covers scores up to 1. Last row covers scores 25 and above.
export const sidekickLevels = [
  null, 1, 2, 3, 3, 4, 5, 5, 6, 7, 7, 8, 9, 10, 10, 11, 12, 12, 13, 14, 15, 15, 16, 17, 17,
]
