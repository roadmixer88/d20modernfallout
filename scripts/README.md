# How to validate custom equipment JSON

Use [validate-equipment.js](validate-equipment.js) to review a player's custom weapon or armor. Validation is read-only by default. Use `--append` for additions or [`--update` for revisions](#6-update-an-existing-custom-item). Both require confirmation, leave player exports unchanged and work on the local catalog without contacting the server.

## 1. Get an export

In **Gear**, expand a custom weapon or armor and select **Export JSON**. Each UTF-8 file should contain one item and be no larger than 64 KiB.

To try the CLI without a player export, save this example as `Moon shell.json` in the repository root.

```json
{
  "format": "d20-modern-fallout/equipment",
  "version": 1,
  "item": {
    "name": "Moon shell",
    "stockUnit": "armor",
    "kind": "armor",
    "category": "light",
    "equipmentBonus": 2,
    "nonproficientBonus": 1,
    "armorPenalty": -1,
    "dr": 1,
    "weightLb": 4.5
  }
}
```

## 2. Run the validator

Use Node.js 24 or newer. Open PowerShell in the repository root, where `package.json` lives. Quote paths containing spaces.

```powershell
npm run validate:equipment -- "Moon shell.json"
```

You can also run the script directly. If you're already in the `scripts` directory, use `node validate-equipment.js "..\Moon shell.json"`.

To check several exports together, pass each path as a separate argument. Replace `Sunbeam.json` with the path to your second export.

```powershell
node scripts/validate-equipment.js "Moon shell.json" "Sunbeam.json"
```

For a usage reminder, run `node scripts/validate-equipment.js --help` or use `-h`.

## 3. Read the result

**VALID** means the file passed the checks. The CLI prints a catalog-ready JSON object with a suggested ID. For example, the sample above gains a default `proficiency` of `Armor Proficiency (light)` in the output. The original file stays unchanged.

**Warning** means the item passed but needs attention. An omitted `weightLb` produces this message.

```text
Warning: Weight missing. Carried totals will be incomplete.
```

Enter a weight in pounds if known. Use `0` only for a weightless item.

**INVALID** includes the filename and reason. The CLI continues checking the remaining files. To see a duplicate error, pass the sample twice.

```powershell
node scripts/validate-equipment.js "Moon shell.json" "Moon shell.json"
```

The first copy passes and the second produces the following error.

```text
INVALID "Moon shell.json" — Duplicate name "Moon shell" in "Moon shell.json".
```

| Problem | How to fix it |
| --- | --- |
| Duplicate name | Check the local catalog and earlier valid files in the same run. Rename the item in Gear and export it again. Changing capitalization, spacing or the filename won't resolve a name conflict. |
| Invalid JSON or unsupported version | Export again from Gear. Keep the outer `format`, `version` and `item` fields shown above. |
| Unexpected or empty fields | Remove empty optional fields and character-specific data such as `quantity`, `loaded` or `id`. |
| Invalid item stats | Correct the field named in the error. For example, use a number for `weightLb`, such as `4.5`, instead of the string `"4.5 lb"`. |
| File exceeds 64 KiB | Check that the file contains one item. Shorten lengthy notes and export again. |

## 4. Use the results in PowerShell

Run Node directly with `--json` to get an array of results without npm's command banner. Each result contains `file` and `valid`. Passing files include `item`, `suggestedId` and `warnings`. The default text output combines the ID and item for easy copying. Failed files include `error`.

```powershell
$results = node scripts/validate-equipment.js --json "Moon shell.json" "Sunbeam.json" | ConvertFrom-Json
$code = $LASTEXITCODE
$results | Select-Object file, valid, warnings, error
$results | Where-Object valid | ForEach-Object { $_.item }
```

| Exit code | Meaning |
| --- | --- |
| `0` | Validation passed, the GM approved or declined the update, or help was requested. |
| `1` | Validation failed, a file could not be read, or the catalog update failed. |
| `2` | A filename was missing from the command or an option was invalid. |

## 5. Publish Moon shell manually

The server reads [packages/compendium/custom-equipment.json](../packages/compendium/custom-equipment.json) at startup. You can approve an addition from the terminal and deploy the updated file when ready.

### Review and approve from the terminal

```powershell
npm run validate:equipment -- --append "Moon shell.json"
```

Review the stats, suggested ID, warnings and destination path. The CLI then asks for confirmation.

```text
Append this item? [y/N] yes
Appended 1 item. Deploy the updated catalog and restart the Node API.
```

Type **y** or **yes** and press Enter to save. Pressing Enter alone or giving any other answer cancels the update. The CLI validates the combined catalog before replacing the file. If someone changes the catalog while you review it, run the command again to review against the latest version.

To approve several items together, pass all their paths in one command.

```powershell
node scripts/validate-equipment.js --append "Moon shell.json" "Sunbeam.json"
```

One confirmation covers the entire batch. If any export is invalid or duplicates an existing or submitted name, nothing is added. If you already added Moon shell above, pass only the remaining export. To approve a subset, cancel and rerun with those files. Use `--append` separately from `--json` and `--catalog`.

### Inspect the saved file

With only the example added, the catalog looks like this.

```json
[
  {
    "id": "homebrew.armor.moon-shell",
    "stockUnit": "armor",
    "kind": "armor",
    "name": "Moon shell",
    "category": "light",
    "weightLb": 4.5,
    "equipmentBonus": 2,
    "nonproficientBonus": 1,
    "armorPenalty": -1,
    "dr": 1,
    "proficiency": "Armor Proficiency (light)"
  }
]
```

The CLI handles commas and saves the UTF-8 array without the player's export wrapper. The server marks each entry **GM-approved homebrew**.

**Keep each ID stable.** The CLI suggests an unused ID beginning with `homebrew.`. Saved characters use that ID even if the display name changes. Use `--update` to revise an existing item in place. Removing an item can break saved inventory links.

### Check the entire catalog before deploying

```powershell
npm run validate:equipment -- --catalog
```

With just the example and the current built-in collection, expect `VALID catalog — 1 custom, 234 total`. You can also check a staged file with `node scripts/validate-equipment.js --catalog "candidate.json"`.

Fix any errors before restarting. The server rejects an invalid catalog at startup. Check the indicated entry for malformed stats, a duplicate name or ID, or an unexpected field. If JSON parsing fails, check brackets, quotes and commas. After adding an item, validating its original player export again will report a duplicate. Use `--catalog` to check already approved items.

### Verify the server

For a local check, run `npm run dev` for the app and API together or `npm run dev:api` for the API alone. If already running, restart the command to load the updated catalog. For a shared campaign, deploy the updated catalog to the Node server players use and restart that API process. Run the following in a second PowerShell terminal. For a remote check, replace the local base URL with the address of the shared API, ending in `/api`.

```powershell
$base = 'http://127.0.0.1:3001/api'
$id = 'homebrew.armor.moon-shell'
$catalog = Invoke-RestMethod "$base/compendium/equipment"
$listed = @($catalog.items | Where-Object { $_.id -eq $id })
if ($listed.Count -ne 1) { throw "Expected one Moon shell entry, found $($listed.Count)" }
$detail = (Invoke-RestMethod "$base/compendium/equipment/$id").item
$detail | Select-Object id, name, stockUnit, weightLb, equipmentBonus, dr
```

Expect one match and a detail record showing `homebrew.armor.moon-shell`, `Moon shell`, `armor`, `4.5`, `2` and `1`. If the item is missing, check the ID and confirm that the server restarted with the updated JSON file.

### Verify as a player

1. For local development, open the URL Vite prints. If you started only the API with `npm run dev:api`, run `npm run dev:web` in a separate terminal first. For a shared campaign, open the players' site. Use a fresh browser profile so a locally imported copy cannot confuse the check.
2. Open **Gear → Browse equipment catalog**, clear any filters and search for **Moon shell**. Open the result and confirm **GM-approved homebrew**, **4.5 lb**, **Defense bonus +2** and **Damage reduction 1**.
3. Leave quantity at **1**, select **Add to Gear**, then **View Gear**. Confirm **Moon shell** appears under **Armor**. Reload the page and return to Gear to verify that the saved entry still resolves.

Publishing makes the item available for players to select. Each player chooses whether to add it. If the API checks pass but the item is missing in the browser, reload the sheet and confirm the site uses the same API you checked.

Players who already own a personal copy can [link it to the published item](../README.md#link-a-personal-item-after-gm-approval). In Gear, expand the existing row, choose **Link to catalog**, compare the two versions and select **Confirm link**. This keeps the existing quantity and equipped status without adding another copy.

## 6. Update an existing custom item

Use the original catalog ID and one complete, revised Gear export. The CLI replaces the entry in its current position and keeps its ID. **Optional fields omitted from the new export can be removed or reset to defaults.** Review those changes before approving.

1. Find the existing ID in [custom-equipment.json](../packages/compendium/custom-equipment.json). You can also list IDs from the repository root in PowerShell.

   ```powershell
   $items = Get-Content -Raw packages/compendium/custom-equipment.json | ConvertFrom-Json
   $items | Select-Object id, name
   ```

2. For the Moon shell example, make a copy of the original player export from step 1 as `Moon shell revised.json`. Change `item.name` to `Moon shell Mk II` and `item.dr` to `2`. Leave the ID out of the export. It comes from the command.

   ```powershell
   npm run validate:equipment -- --update homebrew.armor.moon-shell "Moon shell revised.json"
   ```

3. Review the proposed JSON, warnings and field changes. The comparison for this example includes these lines.

   ```text
   Changes to "Moon shell" (ID stays homebrew.armor.moon-shell):
     name: "Moon shell" -> "Moon shell Mk II"
     dr: 1 -> 2
   ```

   At `Update homebrew.armor.moon-shell? [y/N]`, type **yes** or **y** to save. Press Enter to cancel. An unchanged export leaves the file untouched without prompting.

4. Run `npm run validate:equipment -- --catalog`, deploy the file and restart the Node API. Repeat the [server check](#verify-the-server) using the **original ID**. Expect one item named `Moon shell Mk II` with `dr` equal to `2`. Reload an existing character that equipped the catalog item and check its damage reduction in Combat.

After deployment, have players reload the sheet. When the updated catalog loads, the sheet refreshes linked items in the browser's saved roster by catalog ID. It updates the name, weight, capacity and ammunition, recalculates carried weight and preserves inventory quantities, row IDs and equipment selections. Independently imported items and free-form entries remain unchanged, even if they have the same name.

An explicit catalog weight, including zero, replaces any local estimate. When the catalog has no weight, an existing local estimate remains usable. Loaded counts stay within the new capacity. If capacity shrinks below the saved count or disappears, the sheet shows a notice about the reduction. A stack that gains capacity keeps one loaded count for the row. If the catalog is unavailable or an ID is missing, the sheet keeps the last saved values.

Only existing homebrew IDs are eligible. A revision may reuse its own name, but it cannot take another entry's name or switch between weapon and armor. Run one update at a time without `--append`, `--catalog` or `--json`. If the catalog changes during review, rerun the command to compare against the latest version.
