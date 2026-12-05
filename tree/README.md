# pstack for opencode 2

An unofficial opencode 2 port of [pstack](https://github.com/cursor/plugins/tree/main/pstack)
by Lauren Tan. pstack is MIT licensed.

This tree holds pstack's skills, slash commands, and subagents for an opencode
project. It keeps pstack's Cursor vocabulary and maps it to opencode in
`docs/harness/opencode.md`, which every skill reads once per session.

## What you get

- `skills/<name>/SKILL.md`: all pstack skills, with opencode frontmatter.
- `commands/<name>.md`: one slash command per skill, such as `/poteto-mode`.
- `agents/poteto-agent.md` and `agents/comment-sicko.md`: pstack subagents.
- `docs/guide/`: the pstack guide.
- `docs/harness/opencode.md`: the Cursor-to-opencode adapter.

## Use

Type `/poteto-mode` before your task, or ask to use poteto-mode. Run
`/setup-pstack` once to choose models and a reasoning budget. opencode model
ids are `provider/model` (optionally `provider/model#variant`); run
`opencode models` to see yours.

Skills that call Cursor-only features (Automations, Bugbot, cloud agents) or
commands from other Cursor plugins are skipped with a one-line note, per the
adapter. Nothing stops; the next step runs.
