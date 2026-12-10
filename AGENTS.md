# d20 Modern Fallout

The main Codex conversation coordinates delivery. Use [the agent workflow](docs/agent-workflow.md) to delegate scoped tasks, exchange handoffs, and report acceptance evidence. Project custom agents are defined in `.codex/agents/`.

Use the user's approved requirements and cited rules references as inputs. Raise ambiguities that affect rules behavior or scope to the coordinator. The user owns feature requirements and decisions about ambiguous rules interpretations.

Keep React UI in `apps/web/`, HTTP concerns in `apps/api/`, shared calculations in `packages/rules/`, and structured data in `packages/compendium/`. Verify changes at the feature's normal entry point. For local commands, see [the README](README.md).
