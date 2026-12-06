# pstack for opencode 2

An unofficial opencode 2 port of [pstack](https://github.com/cursor/plugins/tree/main/pstack)
by Lauren Tan. pstack is MIT licensed.

This tree holds pstack's skills, slash commands, and subagents for an opencode
project. It keeps pstack's Cursor vocabulary and maps it to opencode in
`docs/harness/opencode.md`, which every skill reads once per session.

## Install

Copy the whole `tree/` into a project's `.opencode/`, or run the installer:

```bash
cp -R tree/. /path/to/project/.opencode/
# or
node install.mjs /path/to/project
```

Then quit and restart opencode. Config and skills are loaded at startup.

pstack's playbooks drive a todo list. opencode 2 disables todos by default, so
add this to the project or global config if you want the `todowrite` tool:

```json
{ "experimental": { "todo": true } }
```

Without it, the agent keeps the list in its reply and updates it each phase.

To install for every project instead, use the global flag:

```bash
node install.mjs --global
```

That copies into `~/.config/opencode/` (or `$XDG_CONFIG_HOME/opencode/`).
Add `--force` to overwrite files that already exist.

## Uninstall

```bash
node uninstall.mjs /path/to/project
# or, for the global install
node uninstall.mjs --global
```

The uninstaller reads `.pstack-manifest.json` written at install time, so it
removes only the files this installer copied. Your own skills, commands, and
agents stay untouched. Add `--dry-run` to preview.

## What you get

- `skills/<name>/SKILL.md`: all pstack and cursor-team-kit skills.
- `commands/<name>.md`: one slash command per skill, such as `/poteto-mode`,
  `/deslop`, `/control-ui`, or `/control-cli`.
- `agents/`: `poteto-agent`, `comment-sicko`, `ci-watcher`, and
  `thermo-nuclear-code-quality-review`.
- `docs/guide/`: the pstack guide.
- `docs/cursor-team-kit/`: the cursor-team-kit README and optional rules.
- `docs/harness/opencode.md`: the Cursor-to-opencode adapter.

## Use

Type `/poteto-mode` before your task, or ask to use poteto-mode. Run
`/setup-pstack` once to choose models and a reasoning budget. opencode model
ids are `provider/model` (optionally `provider/model#variant`); run
`opencode models` to see yours.

Skills that call Cursor-only features (Automations, Bugbot, cloud agents) or
commands from other Cursor plugins are skipped with a one-line note, per the
adapter. Nothing stops; the next step runs.

## Optional team-kit rules

cursor-team-kit ships two always-applied rules. opencode has no `.mdc` rules, so
they are copied to `docs/cursor-team-kit/rules.md`. Add that file to
`instructions` in `opencode.json(c)` if you want them always on.

## Regenerate

The port is generated from the two plugin directories. Set `PSTACK_SOURCE` and
`TEAM_KIT_SOURCE` to their checkouts, then run:

```bash
PSTACK_SOURCE=/path/to/plugins/pstack \
TEAM_KIT_SOURCE=/path/to/plugins/cursor-team-kit \
node generate.mjs
```

The generated `tree/` and installer files are checked into this repository.
