// Apocalypse p. 27, Table 2–13. Holding a shield is separate from wearing armor.
export function isShield(item) {
  return item.name === 'Improvised shield' && !item.scratchArmor && !item.stockType && !item.stockUnit && !item.equipment && !item.catalogId
}

export function heldShield(character) {
  return character.inventory?.find(item => item.shieldHeld === true && isShield(item) &&
    item.quantity === 1 && item.carryStatus !== 'stored')
}
