# pstack and cursor-team-kit in opencode 2

pstack and cursor-team-kit skills use Cursor names. opencode 2 reads skills,
commands, and subagents from `.opencode/`, so read this file once per session,
then map each Cursor name in a skill with the tables below. `<pstack>` means the
folder that holds `skills/` and `docs/` (normally `.opencode/`).

If a Cursor field has no row, drop it and say so. Never pass a field or value
the opencode schema rejects.

## Invoking a skill

opencode exposes every pstack skill through the `skill` tool. When a skill says
to run another pstack skill, call `skill` with `id` set to that skill's ID. Every
`/name` below is installed as an opencode command, so the user can type it at the
prompt. A command only loads the skill; the skill still owns the workflow.

Paths inside a skill are relative to the directory that holds its `SKILL.md`, not
the project root. The `skill` tool reports that base directory; resolve bundled
`references/`, `playbooks/`, and `scripts/` paths against it.

## Tools

| Cursor | opencode 2 |
| --- | --- |
| `Task` | `subagent` |
| `AskQuestion` | `question` |
| Open a todolist, or copy steps into the todolist tool | `todowrite` when enabled (see Todos); otherwise keep the list in your reply and update it at each phase. |
| `Grep` | `grep` |
| `Glob` | `glob` |
| `Read` | `read` |
| `Write` | `write` |
| `Edit` | `edit` |
| `Bash` | `shell` |
| Run another pstack skill (`/name` or "the **name** skill") | Call `skill` with `id: "<name>"`, or the user types `/name`. |

## Todos

opencode 2 disables todos by default. To give the agent the `todowrite` tool,
set this in the project or global config:

```json
{ "experimental": { "todo": true } }
```

Without it, keep the list in your reply and update it at each phase.

## Subagents

| Cursor | opencode 2 |
| --- | --- |
| `subagent_type: generalPurpose` | `subagent` with agent `general` |
| `subagent_type: "poteto-agent"` | `subagent` with agent `poteto-agent` |
| `subagent_type: "comment-sicko"` | `subagent` with agent `comment-sicko` |
| `subagent_type: "explore"` | `subagent` with agent `explore`. |
| `subagent_type: "shell"` | Use the `shell` tool directly, or `subagent` with agent `general`. |
| `readonly: true` | `subagent` with agent `explore`, and add "do not edit files" to the brief. Verify with `git status` afterward. |
| `readonly: false` | `general`, or the named agent. |
| `environment: "cloud"` | Use the `opencode.worktree_create` tool to give the worker a local worktree. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Tell the worker to check out `<b>` first. |
| `run_in_background: true` | Omit; `subagent` always runs in the background. |
| `resume` | Pass the returned `sessionID` to `subagent` to continue that child. |
| `file_attachments` | List the paths in the brief. |

The `model` for a subagent is set on `.opencode/agents/<agent>.md` (or
`agents.<id>.model` in config). The `subagent` tool takes an agent ID, not a
per-call model.

## Models

Cursor slugs such as `claude-opus-5-5-xhigh-fast`, `claude-fable-5-2-high`, and
`gemini-4-neon-xhigh` are not opencode model IDs. In opencode 2 a model is
`provider/model`, with an optional `#variant`; run `opencode models` to list
yours.

| Cursor | opencode 2 |
| --- | --- |
| A `claude-*`, `gemini-*`, `grok-*`, or `gpt-*` slug | Pick a real `provider/model` or `provider/model#variant` from `opencode models` with the closest family and reasoning level, or omit `model` to inherit the session model. Say which you chose. |
| `auto` or `inherit-parent` | Omit `model`. |
| `<model> <effort>` (`opus xhigh`) | Use `provider/model#<variant>`. |

## setup-pstack

`setup-pstack` writes an always-applied model rule. In opencode 2:

- Detect with `opencode models` (and `opencode models --verbose` for details). A
  model is `provider/model` or `provider/model#variant`.
- Write `~/.config/opencode/pstack-models.md` with no frontmatter, the comment
  lines, the `# budget` line, and one line per role.
- Add that file to `instructions` in `~/.config/opencode/opencode.json` or
  `opencode.jsonc` (create the array if it is missing). Do not put the role
  lines in `AGENTS.md`.
- Ask for the budget with the `question` tool.

opencode 2 accepts both V1 and native V2 config shapes, so do not rewrite
unrelated settings.

## Paths

| Cursor | opencode 2 |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.opencode/skills/`, `~/.config/opencode/skills/` |
| `~/.cursor/plugins/` | `.opencode/` or `~/.config/opencode/` |
| `.cursor/rules/*.mdc` | `AGENTS.md`, or `instructions` in `opencode.json(c)` |
| `~/.cursor/rules/pstack-models.mdc` | `~/.config/opencode/pstack-models.md` (see setup-pstack) |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | `opencode session` or the server API, or the session database. |

## Cursor-only features

opencode 2 has no Cursor Automations, Bugbot, or cloud agents. When a step needs
one, put one line in your reply, `Skipped in opencode: <step>. <reason>.`, then go
on to the next step. Do not stop, ask, or retry. When a later step needs what the
skipped step made, such as a URL or a key, leave a placeholder and name it in the
line.

| Cursor | opencode 2 |
| --- | --- |
| Cursor Automations, routine calls, `api2.cursor.sh/automations`, routine wakes, `SendToUser` | Skip with the line. |
| Bugbot | Treat Bugbot comments as ordinary review threads; triage with the forge command the step gives. Skip a step that only configures Bugbot. |
| Cursor cloud agents | Skip; use the `opencode.worktree_create` tool as in Subagents. |
| A built-in PR tool | Use the forge command the step gives, such as `gh pr create`. That is not a skip. |

## cursor-team-kit rules

cursor-team-kit ships two always-applied `.mdc` rules. opencode has no
always-applied `.mdc` rules, so the pack copies them to
`.opencode/docs/cursor-team-kit/rules.md`. Add that file to `instructions` in
`opencode.json(c)` to apply them.

## Other Cursor plugins

This pack bundles pstack and cursor-team-kit, so `/deslop`, `control-ui`, and
`control-cli` are installed. Other playbooks may call commands from other Cursor
plugins, such as `/loop`, `/visualize`, and `/orchestrate`. If the command is
not installed in opencode, skip the step with the line above and use the
nearest opencode tool, for example `shell` for a loop that runs a command until
it passes.
