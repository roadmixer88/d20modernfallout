# Release notes

## 0.2.0

### Character sheet and Field Manual

- Choose Agender, Genderfluid, Man, Nonbinary or Woman, enter your own description, or leave gender blank. Choose a physical build independently.
- Take Charm for one gender at full Charismatic Hero level or for All genders at half level, rounded down with a minimum of +1. Each additional choice costs another talent. Only the highest matching bonus applies.
- Choose either Den Leader or Pack Alpha when your Deathclaw qualifies. Entering one path closes the other. Search for either the original or current class names in both manual modes.
- The [campaign rules](docs/gender-rules-review.md) remove the sex penalty from Disguise and explain how to resolve Object Reading and other gender-related effects.

### Upgrading from 0.1.0

- Existing Deathclaw levels and class IDs carry forward. Tools matching class names should use the stable IDs `fallout.class.den-mother` and `fallout.class.alpha-male` for Den Leader and Pack Alpha respectively.
- If a saved Charm lacks a choice, open **Progression**, enter a choice, confirm it with the GM and select **Restore Charm**. This costs no talent. Imported Charm choices must be text. Correct a malformed `option` or omit it to use the restoration workflow.
- A damaged advancement history no longer blocks access to healthy characters. The sheet preserves the original roster and blocks unsafe overwrites.
