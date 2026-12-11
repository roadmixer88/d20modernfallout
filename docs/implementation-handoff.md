# Prompt for the next implementation session

Continue implementation of the d20 Modern Fallout character sheet and compendium from the committed baseline in `C:\Users\brent\OneDrive\Documents\ChatGPT\d20modernfallout`. Verify the Git root, branch, and working tree before editing. Read `AGENTS.md` and follow the repository's agent workflow and Conventional Commits guidance.

## Campaign authority

- Start with [the consolidated Fallout ruleset](fallout-ruleset.md) and its [implementation gaps](fallout-ruleset.md#open-items-before-implementation). Use [the adjudication log](rules-adjudication-questions.md) for exact rulings and physical PDF page references. Use [the starting packages](design/fallout-starting-equipment.md) and [availability rules](design/fallout-equipment-availability.md) for stock and character creation.
- Approved campaign rulings override source wording. Use Core for unspecified procedures and applicable supplements for approved options. Converted JSON is mixed source and campaign data. Publish only curated entries through the campaign compendium. Keep source provenance and eligibility explicit.
- The 2277 baseline is wasteland PL 4–5 with pockets of PL 0–3. Prewar PL 6 survives in faction stock, vaults, and rare salvage. PL 7 is the prototype ceiling. Starting gear uses PL 4 and selected PL 5 with approved exceptions. Magic FX, spacecraft feats, and Aura Sight are reference-only. Psionic options depend on approved progression unlocks. Robots are NPCs. When a new permanent ruling is needed, apply the priorities in order: rule of cool, balance over power creep, clarity over ambiguity.

## Implemented baseline

- The React character sheet has Overview, Skills, Combat, Gear, Progression, and Campaign views, local persistence for supported edits, and tests. The [main sheet PRD](prd/001-main-character-sheet-ui.md) documents the expected interaction patterns.
- The [equipment catalog](../packages/compendium/campaign-equipment.js) publishes eight approved entries. GET `/api/compendium/equipment` returns the collection. GET `/api/compendium/equipment/:id` returns one record by stable ID. See [the API documentation](../packages/compendium/README.md).
- Medium and Large hunting rifles both use three-round internal magazines. The Medium profile belongs in eligible Human and Ghoul starting pools. The Super Mutant package uses the Large variant and one spare reload. Use the recorded profiles and preserve inherited pool choices.
- The recent rules decisions are complete. Bonsai produces 1d4 fruits per tree every seven in-game days, first at day seven after taking it. Chamelion gives +4 competence on Hide for 10 minutes, with no concealment, addiction roll, or crash. Med-X and Berry Mentats are PL 5 with distinct stock sources. Fixer has a catalog record for its approved 24-hour suppression. The API exposes records and recipes. Character inventory editing and automated chem effects are still pending.

## Next implementation slice

1. Connect Gear to the equipment API. Add a catalog picker that lets a player inspect and add a linked item, retains free-form inventory, and handles loading, unavailable data, and no results. Use stable catalog IDs for references and independent instance IDs for inventory rows. Preserve existing saved characters, edit behavior, and navigation to equipped Combat details.
2. Persist and display quantities. Keep Med-X and Berry Mentats as separate finished-dose entries and keep recipe inputs separate from finished-dose stock. A recipe or listed stock source does not itself give the character an item. Keep loaded ammunition or charges separate from reserves when those fields are represented. Track SEC and MFC separately.
3. Verify the workflow through the running sheet and API, including save and reload, older saved data, both rifle variants, separate chem doses and ingredients, and API errors. Run `npm test` and `npm run build`. The baseline API smoke check and all 19 existing tests passed.

After that slice, expand the campaign override and eligibility layer with the approved mechanics flagged in the ruleset. For automated chem effects, model applications per dose, with separate duration, withdrawal, suppression, recovery, and ownership of temporary HP. Keep React in `apps/web`, HTTP handling in `apps/api`, shared calculations in `packages/rules`, and catalog data in `packages/compendium`. Use the approved rulings and resolve only genuinely unspecified behavior with the user.
