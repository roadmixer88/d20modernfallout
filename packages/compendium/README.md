# Compendium

The initial Fallout equipment catalog publishes the approved campaign longarms and selected approved chems from the structured records. It uses a limited list of known campaign entries because the converted records also contain source-only material and values superseded by adjudication.

- `GET /api/compendium/equipment` returns `{ items }`.
- `GET /api/compendium/equipment/:id` returns `{ item }` for a published ID.
- Each finished chem dose has its own item ID. Crafting inputs are listed under its recipe and have separate stock from finished doses. A published stock source describes where a dose can come from. Actual availability depends on the settlement or faction.

The campaign rules catalog exposes curated overrides alongside the equipment catalog. Records retain their source ID and PDF page metadata and list the campaign adjudications applied. Eligibility describes access to the option. Normal prerequisites still apply.

- `GET /api/compendium/rules` returns `{ items }`.
- `GET /api/compendium/rules/:id` returns `{ item }` for a published ID.
