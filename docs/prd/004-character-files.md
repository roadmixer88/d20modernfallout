# PRD 004 · Character files

**Status** Implemented. Both download and load are available under Character files in the roster controls.

## Player goal

Keep a portable copy of the character currently on screen, even when the browser cannot save recent edits. Browser autosave continues unchanged. Each download produces a separate snapshot. Later edits do not update downloaded files.

## Download a character

**Download character** exports one active sheet, including the sample character Rowan or a created character. The API remains read-only. The browser handles both download and restore locally.

### Player experience

1. Place **Character files** beside the existing roster controls, separate from **Remove character**. Keep it available from every sheet tab, including when the roster selector is hidden.
2. Show the active name and a short notice near the action. Suggested text is “Includes notes and applied edits. Finish editing before downloading.” When a notebook draft is pending, identify it as excluded and let the player return to finish it. Never submit a form implicitly.
3. Request a download using a readable filename such as `Rowan-Vale-2026-12-18.character.json`. Show “Download requested” and the filename. The browser decides where to save and how to handle duplicate names. A request does not confirm a completed write.
4. On failure, show an inline explanation and allow retry. Keep **Session only** or conflict warnings visible throughout. If pending edits affect other characters, remind the player that each file contains one sheet.
5. Keep the action keyboard accessible, announce feedback separately from roster status, and stack controls on narrow screens. No new tab or permanent settings panel.

### File contract

Use UTF-8 JSON with four top-level fields.

| Field | Version 1 requirement |
| --- | --- |
| `format` | Exact identifier `d20-modern-fallout.character`, distinct from equipment files |
| `version` | Integer `1`, independent of the application release number |
| `exportedAt` | UTC ISO 8601 timestamp |
| `character` | Complete persistent character state from the active, hydrated sheet. Preserve sample or created origin explicitly. Rowan may have no roster ID. |

Include identity, advancement, skills and favorites, manual adjustments, inventory and custom equipment, equipped item references, applied notes, HP, conditions, ongoing projects and persistent combat state. Preserve item IDs and catalog references. The file is readable plain text and may contain private notes. Shared catalog content may differ on another installation.

Exclude other roster records, storage keys and conflict metadata, open forms and drafts, roll history, temporary targeting choices, search filters, current tab and catalog caches. Cross-character references do not authorize exporting the referenced character.

### Implementation boundaries

- Take the current character from [useRoster](../../apps/web/src/use-roster.js) via [CharacterSheet](../../apps/web/src/pages/character-sheet.jsx) and [RosterControls](../../apps/web/src/components/roster-controls.jsx). Reading browser storage could miss session-only edits or include only Rowan’s partial overlay.
- Separate snapshot serialization, safe filename generation and browser download in a web module. Use the [equipment download](../../apps/web/src/custom-equipment.js) pattern, a JSON Blob and a temporary object URL. Release the URL and remove temporary elements after use. Provide a fallback name for blank or invalid filenames.
- Keep the export independent of storage writes, network access and catalog availability. Do not clear dirty flags, change the active character or alter the saved roster.

## Load a character file

The **Character files** disclosure contains **Download character** and **Load character file**. Use the native file chooser. Preview the name, level, classes, inventory and note counts, export date and unresolved references before offering **Add as new character**. Cancel or Escape returns focus to the initiating control.

- Limit files to 8 MiB before reading. Check the format, supported version, nested records, valid numbers, unique IDs and equipment references. Reject invalid files without changing the active sheet. Browser storage may have less free space than the file limit.
- Apply [existing restoration and migration logic](../../apps/web/src/character-storage.js) to a copy, including whole-rank conversion. Recompute derived totals. Give imported roster characters fresh IDs. Preserve internal inventory links and distinguish self-references from links to other heroes. Never silently bind unresolved links to another player.
- Preserve Rowan’s sample behavior. Imported samples have a roster ID and retain `sampleOrigin: true` for the illustrative header, occupation editor, [attack profiles](../../apps/web/src/views/attack-profiles.jsx) and [passives](../../packages/rules/passives.js).
- Warn about missing catalog data and retain recoverable item information. Preserve storage conflict and duplicate salvage checks. Block conflicting imports with a specific explanation. Never silently replace or merge an existing character.
- Confirm that the new record persisted before reporting success. On cancellation, invalid input or failed storage, preserve existing records and the active sheet. Keep the original file available for retry.

## Acceptance checks

| Scenario | Expected result |
| --- | --- |
| Download Rowan, then switch between two created heroes with the same name | Each file contains only the selected sheet, including its own notes and gear. |
| Apply an edit while storage is unavailable or another tab has changed the save | The file includes the applied edit. The warning remains and the stored record is untouched. |
| Leave an unfinished note or edit open | Applied values export. Drafts remain editable and excluded. |
| Download twice, including a name with non-ASCII text or path separators | JSON parses, the character name is intact, filenames are safe and temporary resources are released. |
| Test keyboard and phone layouts, offline catalog and download failure | The action stays reachable, feedback is announced and retry preserves the sheet. |
| Reopen a snapshot in a fresh browser profile and reload | Notes, skill ranks, gear links, conditions and progression survive. Only expected identity, migration and derived-field changes occur. |
| Try malformed, oversized, future-version and conflicting files or deny storage | No partial roster update, unintended replacement or loss of session edits. |

Run the focused serializer and sheet tests, a real browser download check and `npm run verify` before release.
