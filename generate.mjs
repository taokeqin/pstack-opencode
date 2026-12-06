#!/usr/bin/env node

import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const PSTACK = process.env.PSTACK_SOURCE ?? join(ROOT, "..", "plugins", "pstack");
const TEAM_KIT = process.env.TEAM_KIT_SOURCE ?? join(ROOT, "..", "plugins", "cursor-team-kit");
const DOCS = join(PSTACK, "docs");
const TEAM_RULES = join(TEAM_KIT, "rules");
const SKILL_SOURCES = [
  { name: "pstack", skills: join(PSTACK, "skills"), agents: join(PSTACK, "agents") },
  { name: "cursor-team-kit", skills: join(TEAM_KIT, "skills"), agents: join(TEAM_KIT, "agents") },
];
const OUT = ROOT;
const TREE = "tree";
const ADAPTER = "docs/harness/opencode.md";
const ADAPTER_SOURCE = join(ROOT, "adapter.md");
const COMMAND = "node generate.mjs";
const ADAPTER_LINE_SKILL =
  "In opencode, read the opencode adapter at `.opencode/docs/harness/opencode.md` (from the project root) once per session before you follow this skill. It maps Cursor names to opencode.";
const ADAPTER_LINE_AGENT = ADAPTER_LINE_SKILL;
const SKILL_DROP = new Set(["icon", "color", "paths"]);
const AGENT_DROP = new Set(["is_background", "model"]);
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const README = `# pstack for opencode 2

An unofficial opencode 2 port of [pstack](https://github.com/cursor/plugins/tree/main/pstack)
by Lauren Tan. pstack is MIT licensed.

This tree holds pstack's skills, slash commands, and subagents for an opencode
project. It keeps pstack's Cursor vocabulary and maps it to opencode in
\`docs/harness/opencode.md\`, which every skill reads once per session.

## Install

Copy the whole \`tree/\` into a project's \`.opencode/\`, or run the installer:

\`\`\`bash
cp -R tree/. /path/to/project/.opencode/
# or
node install.mjs /path/to/project
\`\`\`

Then quit and restart opencode. Config and skills are loaded at startup.

pstack's playbooks drive a todo list. opencode 2 disables todos by default, so
add this to the project or global config if you want the \`todowrite\` tool:

\`\`\`json
{ "experimental": { "todo": true } }
\`\`\`

Without it, the agent keeps the list in its reply and updates it each phase.

To install for every project instead, use the global flag:

\`\`\`bash
node install.mjs --global
\`\`\`

That copies into \`~/.config/opencode/\` (or \`$XDG_CONFIG_HOME/opencode/\`).
Add \`--force\` to overwrite files that already exist.

## Uninstall

\`\`\`bash
node uninstall.mjs /path/to/project
# or, for the global install
node uninstall.mjs --global
\`\`\`

The uninstaller reads \`.pstack-manifest.json\` written at install time, so it
removes only the files this installer copied. Your own skills, commands, and
agents stay untouched. Add \`--dry-run\` to preview.

## What you get

- \`skills/<name>/SKILL.md\`: all pstack and cursor-team-kit skills.
- \`commands/<name>.md\`: one slash command per skill, such as \`/poteto-mode\`,
  \`/deslop\`, \`/control-ui\`, or \`/control-cli\`.
- \`agents/\`: \`poteto-agent\`, \`comment-sicko\`, \`ci-watcher\`, and
  \`thermo-nuclear-code-quality-review\`.
- \`docs/guide/\`: the pstack guide.
- \`docs/cursor-team-kit/\`: the cursor-team-kit README and optional rules.
- \`docs/harness/opencode.md\`: the Cursor-to-opencode adapter.

## Use

Type \`/poteto-mode\` before your task, or ask to use poteto-mode. Run
\`/setup-pstack\` once to choose models and a reasoning budget. opencode model
ids are \`provider/model\` (optionally \`provider/model#variant\`); run
\`opencode models\` to see yours.

Skills that call Cursor-only features (Automations, Bugbot, cloud agents) or
commands from other Cursor plugins are skipped with a one-line note, per the
adapter. Nothing stops; the next step runs.

## Optional team-kit rules

cursor-team-kit ships two always-applied rules. opencode has no \`.mdc\` rules, so
they are copied to \`docs/cursor-team-kit/rules.md\`. Add that file to
\`instructions\` in \`opencode.json(c)\` if you want them always on.

## Regenerate

The port is generated from the two plugin directories. Set \`PSTACK_SOURCE\` and
\`TEAM_KIT_SOURCE\` to their checkouts, then run:

\`\`\`bash
PSTACK_SOURCE=/path/to/plugins/pstack \\
TEAM_KIT_SOURCE=/path/to/plugins/cursor-team-kit \\
${COMMAND}
\`\`\`

The generated \`tree/\` and installer files are checked into this repository.
`;

const INSTALL = `#!/usr/bin/env node

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const tree = join(here, "tree");
const args = process.argv.slice(2);
const force = args.includes("--force") || args.includes("-f");
const globalInstall = args.includes("--global") || args.includes("-g");
const targetArg = args.find((arg) => !arg.startsWith("-"));
const home = homedir();
const configRoot = process.env.XDG_CONFIG_HOME
  ? join(process.env.XDG_CONFIG_HOME, "opencode")
  : join(home, ".config", "opencode");
const target = globalInstall ? undefined : resolve(targetArg ?? process.cwd());
const dest = globalInstall ? configRoot : join(target, ".opencode");

if (!existsSync(join(tree, "skills"))) {
  console.error("install.mjs: cannot find tree/skills next to this script");
  process.exit(1);
}
if (!globalInstall && !existsSync(target)) {
  console.error("install.mjs: target does not exist: " + target);
  process.exit(1);
}

const copied = [];
let skipped = 0;
function copyDir(src, out) {
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(out, name);
    if (statSync(from).isDirectory()) {
      mkdirSync(to, { recursive: true });
      copyDir(from, to);
      continue;
    }
    if (existsSync(to) && !force) {
      console.log("skip (exists): " + to);
      skipped++;
      continue;
    }
    cpSync(from, to);
    copied.push(to);
  }
}

function display(path) {
  return path.startsWith(home) ? "~" + path.slice(home.length) : path;
}

function rewriteGlobalPath(path) {
  if (!path.endsWith(".md")) return;
  if (!path.startsWith(join(dest, "skills")) && !path.startsWith(join(dest, "agents"))) return;
  const text = readFileSync(path, "utf8");
  const next = text
    .replaceAll("(from the project root)", "(from " + display(dest) + ")")
    .replaceAll(".opencode/docs/", display(dest) + "/docs/")
    .replaceAll(".opencode/README.md", display(dest) + "/README.md");
  if (next !== text) writeFileSync(path, next);
}

mkdirSync(dest, { recursive: true });
copyDir(tree, dest);
if (globalInstall) {
  for (const path of copied) rewriteGlobalPath(path);
}

const manifestPath = join(dest, ".pstack-manifest.json");
const owned = new Set();
if (existsSync(manifestPath)) {
  try {
    for (const path of JSON.parse(readFileSync(manifestPath, "utf8")).files ?? []) owned.add(path);
  } catch {}
}
for (const path of copied) owned.add(relative(dest, path));
writeFileSync(
  manifestPath,
  JSON.stringify(
    {
      version: 1,
      mode: globalInstall ? "global" : "project",
      root: dest,
      installedAt: new Date().toISOString(),
      files: [...owned].sort(),
    },
    null,
    2,
  ) + "\\n",
);

console.log("pstack for opencode installed into " + dest);
console.log("Restart opencode, then type /poteto-mode or run /setup-pstack.");
console.log("Uninstall with: node uninstall.mjs " + (globalInstall ? "--global" : JSON.stringify(target)));
if (skipped > 0 && !force) console.log("Re-run with --force to overwrite the " + skipped + " skipped file(s).");
`;

const UNINSTALL = `#!/usr/bin/env node

import { existsSync, readFileSync, readdirSync, rmSync, rmdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

const args = process.argv.slice(2);
const globalInstall = args.includes("--global") || args.includes("-g");
const dryRun = args.includes("--dry-run") || args.includes("-n");
const targetArg = args.find((arg) => !arg.startsWith("-"));
const home = homedir();
const configRoot = process.env.XDG_CONFIG_HOME
  ? join(process.env.XDG_CONFIG_HOME, "opencode")
  : join(home, ".config", "opencode");
const dest = globalInstall ? configRoot : join(resolve(targetArg ?? process.cwd()), ".opencode");
const manifestPath = join(dest, ".pstack-manifest.json");

if (!existsSync(manifestPath)) {
  console.error("uninstall.mjs: no .pstack-manifest.json in " + dest);
  console.error("Nothing is removed, so files this installer did not create stay safe.");
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const files = (manifest.files ?? []).map((path) => join(dest, path));
const dirs = new Set();
let removed = 0;

if (globalInstall && manifest.mode !== "global") {
  console.error("uninstall.mjs: this manifest records a project install, not a global one");
  process.exit(1);
}
if (!globalInstall && manifest.mode === "global") {
  console.error("uninstall.mjs: this manifest records a global install; pass --global");
  process.exit(1);
}

for (const path of files) {
  if (!existsSync(path)) continue;
  if (dryRun) {
    console.log("would remove " + path);
    continue;
  }
  rmSync(path, { force: true });
  removed++;
  let dir = dirname(path);
  while (dir !== dest && dir.startsWith(dest)) {
    dirs.add(dir);
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
}

if (dryRun) {
  console.log("Would remove " + files.filter((path) => existsSync(path)).length + " file(s) from " + dest + ".");
} else {
  for (const dir of [...dirs].sort((a, b) => b.length - a.length)) {
    try {
      if (statSync(dir).isDirectory() && readdirSync(dir).length === 0) rmdirSync(dir);
    } catch {}
  }
  rmSync(manifestPath, { force: true });
  console.log("Removed " + removed + " file(s) from " + dest + ".");
}
`;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function file(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

function splitFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { frontmatter: "", body: text };
  return { frontmatter: match[1], body: text.slice(match[0].length) };
}

function frontmatterValue(frontmatter, key) {
  const lines = frontmatter.split("\n");
  const index = lines.findIndex((line) => new RegExp(`^${key}:`).test(line));
  if (index === -1) return undefined;
  const inline = lines[index].replace(new RegExp(`^${key}:\\s*`), "").trim();
  if (inline && !/^[>|][+-]?$/.test(inline)) {
    return inline.replace(/^(["'])(.*)\1$/, "$2");
  }
  const block = [];
  for (let i = index + 1; i < lines.length; i++) {
    if (!/^[ \t]/.test(lines[i])) break;
    block.push(lines[i].trim());
  }
  return block.join(inline.startsWith("|") ? "\n" : " ").trim();
}

function rewriteFrontmatter(frontmatter, { drop = new Set(), add = [] } = {}) {
  const lines = frontmatter.split("\n").filter((line) => {
    const key = line.match(/^([A-Za-z0-9_-]+):/)?.[1];
    return !(key && drop.has(key));
  });
  for (const line of add) lines.push(line);
  return lines.join("\n").trim();
}

function injectAfterTitle(body, line) {
  const text = body.replace(/^\n+/, "");
  if (/^# /.test(text)) {
    const [title, ...rest] = text.split("\n");
    return [title, "", line, ...rest].join("\n");
  }
  return [line, "", text].join("\n");
}

function rewritePaths(text) {
  return text
    .replaceAll("~/.cursor/skills/", "~/.config/opencode/skills/")
    .replaceAll(".cursor/skills/", ".opencode/skills/")
    .replaceAll("~/.cursor/rules/pstack-models.mdc", "~/.config/opencode/pstack-models.md")
    .replaceAll(".cursor/rules/pstack-models.mdc", "~/.config/opencode/pstack-models.md")
    .replaceAll("pstack-models.mdc", "pstack-models.md")
    .replaceAll("~/.cursor/plugins/", "~/.config/opencode/")
    .replaceAll("../../README.md", ".opencode/README.md")
    .replaceAll("../../docs/", ".opencode/docs/");
}

function adaptSetup(body) {
  return body
    .replace(
      "Enumerate the model slugs you can pass to a `Task` subagent in this session. That is the dependable source. If Cursor also exposes a models API or CLI that lists the user's entitled models, prefer it for completeness.",
      "Run `opencode models` and use its `provider/model` ids.",
    )
    .replace("with `alwaysApply: true`, ", "with no frontmatter, ")
    .replace("---\ndescription: pstack per-role model choices (overrides skill defaults)\nalwaysApply: true\n---\n", "")
    .replace("(omit Task `model` and spawn `generalPurpose`)", "(omit the subagent `model` and use `general`)");
}

function transformSkill(skill, text) {
  text = text.replaceAll("`cursor-team-kit` plugin", "bundled opencode pack").replaceAll("cursor-team-kit plugin", "opencode pack");
  const { frontmatter, body } = splitFrontmatter(text);
  const paths = frontmatterValue(frontmatter, "paths");
  const scope = paths
    ?.replace(/[\[\]"]/g, "")
    .split(/\s*,\s*/)
    .filter(Boolean)
    .map((path) => `\`${path}\``)
    .join(", ");
  let bodyText = rewritePaths(body);
  if (skill === "setup-pstack") bodyText = adaptSetup(bodyText);
  let next = injectAfterTitle(bodyText, ADAPTER_LINE_SKILL);
  if (scope) {
    next = injectAfterTitle(next, `opencode has no path-scoped skills. Load this when editing ${scope}.`);
  }
  return `---\n${rewriteFrontmatter(frontmatter, { drop: SKILL_DROP })}\n---\n\n${next.trimEnd()}\n`;
}

function transformAgent(name, text) {
  text = text.replaceAll("`cursor-team-kit` plugin", "bundled opencode pack").replaceAll("cursor-team-kit plugin", "opencode pack");
  const { frontmatter, body } = splitFrontmatter(text);
  let next = body.replace(/^\n+/, "");
  if (name === "poteto-agent") {
    next = next.replace(
      /With no path, before any other work, search `~\/\.cursor\/plugins\/`[\s\S]*?If no such file exists, stop and tell your parent\./,
      "With no path, before any other work, locate `skills/poteto-mode/SKILL.md` under the project's `.opencode/` or your global `~/.config/opencode/`. If more than one copy exists, use the project copy. If no such file exists, stop and tell your parent.",
    );
  }
  next = injectAfterTitle(rewritePaths(next), ADAPTER_LINE_AGENT);
  return `---\n${rewriteFrontmatter(frontmatter, {
    drop: AGENT_DROP,
    add: ["mode: subagent"],
  })}\n---\n\n${next.trimEnd()}\n`;
}

function command(skill, description) {
  let summary = description.replace(/\s+/g, " ");
  if (summary.length > 160) summary = `${summary.slice(0, 157).replace(/[\s,.;:—-]+$/, "")}...`;
  return `---\ndescription: ${JSON.stringify(summary)}\n---\n\nUse the \`skill\` tool to load the \`${skill}\` skill, then follow it for this request.\n\n$ARGUMENTS\n`;
}

function render() {
  const files = new Map();
  const problems = [];
  const skillOwners = new Map();
  const agentOwners = new Map();
  let skillCount = 0;

  for (const source of SKILL_SOURCES) {
    if (!existsSync(source.skills)) {
      problems.push(`missing skills directory for ${source.name}: ${source.skills}`);
      continue;
    }

    for (const skill of readdirSync(source.skills).filter((name) => existsSync(join(source.skills, name, "SKILL.md")))) {
      if (skillOwners.has(skill)) {
        problems.push(`duplicate skill ${skill} in ${skillOwners.get(skill)} and ${source.name}`);
        continue;
      }
      skillOwners.set(skill, source.name);
      skillCount++;
      if (!SKILL_NAME.test(skill) || skill.length > 64) {
        problems.push(`skills/${skill} is not lowercase words joined by hyphens, at most 64 characters`);
      }
      const dir = join(source.skills, skill);
      const skillText = readFileSync(join(dir, "SKILL.md"), "utf8");
      const { frontmatter } = splitFrontmatter(skillText);
      const name = frontmatterValue(frontmatter, "name");
      const description = frontmatterValue(frontmatter, "description");
      if (name !== skill) problems.push(`skills/${skill}/SKILL.md has name ${JSON.stringify(name ?? "")}, not its folder name ${skill}`);
      if (!description) problems.push(`skills/${skill}/SKILL.md has no description`);

      for (const path of walk(dir)) {
        const rel = relative(dir, path);
        const dest = `${TREE}/skills/${skill}/${rel}`;
        if (path.endsWith(".md")) {
          const raw = readFileSync(path, "utf8");
          const text = rel === "SKILL.md" ? transformSkill(skill, raw) : rewritePaths(raw);
          files.set(dest, { bytes: Buffer.from(text), executable: false });
        } else {
          files.set(dest, file(path));
        }
      }

      files.set(`${TREE}/commands/${skill}.md`, {
        bytes: Buffer.from(command(skill, description ?? skill)),
        executable: false,
      });
    }

    if (!existsSync(source.agents)) continue;
    for (const name of readdirSync(source.agents).filter((name) => name.endsWith(".md"))) {
      const id = name.replace(/\.md$/, "");
      if (agentOwners.has(id)) {
        problems.push(`duplicate agent ${id} in ${agentOwners.get(id)} and ${source.name}`);
        continue;
      }
      agentOwners.set(id, source.name);
      files.set(`${TREE}/agents/${name}`, {
        bytes: Buffer.from(transformAgent(id, readFileSync(join(source.agents, name), "utf8"))),
        executable: false,
      });
    }
  }

  for (const path of walk(DOCS)) {
    const rel = relative(DOCS, path);
    files.set(`${TREE}/docs/${rel}`, file(path));
  }

  const teamReadme = join(TEAM_KIT, "README.md");
  if (existsSync(teamReadme)) files.set(`${TREE}/docs/cursor-team-kit/README.md`, file(teamReadme));

  if (existsSync(TEAM_RULES)) {
    const sections = readdirSync(TEAM_RULES)
      .filter((name) => name.endsWith(".mdc"))
      .sort()
      .map((name) => {
        const body = splitFrontmatter(readFileSync(join(TEAM_RULES, name), "utf8"))
          .body.trim()
          .replace(/^# .*\n+/, "");
        return `## ${name.replace(/\.mdc$/, "")}\n\n${body}\n`;
      });
    if (sections.length > 0) {
      const text = `# cursor-team-kit rules\n\nopencode has no always-applied .mdc rules. Add this file to \`instructions\` in \`opencode.json(c)\` to apply them.\n\n${sections.join("\n")}`;
      files.set(`${TREE}/docs/cursor-team-kit/rules.md`, { bytes: Buffer.from(text), executable: false });
    }
  }

  if (!existsSync(ADAPTER_SOURCE)) problems.push("missing adapter.md");
  else files.set(`${TREE}/${ADAPTER}`, { bytes: readFileSync(ADAPTER_SOURCE), executable: false });
  if (!files.has(`${TREE}/${ADAPTER}`)) problems.push(`missing ${ADAPTER}`);

  const installedReadme = README
    .replace(/## Install[\s\S]*?## What you get/, "## What you get")
    .replace(/\n## Regenerate[\s\S]*$/, "");
  files.set(`${TREE}/README.md`, { bytes: Buffer.from(installedReadme), executable: false });
  files.set("README.md", { bytes: Buffer.from(README), executable: false });
  files.set("LICENSE", file(join(PSTACK, "LICENSE")));
  files.set("LICENSE-cursor-team-kit", file(join(TEAM_KIT, "LICENSE")));
  files.set("install.mjs", { bytes: Buffer.from(INSTALL), executable: true });
  files.set("uninstall.mjs", { bytes: Buffer.from(UNINSTALL), executable: true });

  for (const problem of problems) console.log(`FAIL ${problem}`);
  if (problems.length > 0) process.exit(1);
  return { files, skillCount };
}

const { files, skillCount } = render();

if (process.argv.includes("--check")) {
  const managed = (path) => path === "README.md" || path === "LICENSE" || path === "LICENSE-cursor-team-kit" || path === "install.mjs" || path === "uninstall.mjs" || path.startsWith(`${TREE}/`);
  const onDisk = new Map(
    existsSync(OUT)
      ? walk(OUT)
          .map((path) => relative(OUT, path))
          .filter(managed)
          .map((path) => [path, file(join(OUT, path))])
      : [],
  );
  const drifted = [...new Set([...files.keys(), ...onDisk.keys()])].sort().filter((path) => {
    const [want, have] = [files.get(path), onDisk.get(path)];
    return !want || !have || !want.bytes.equals(have.bytes) || want.executable !== have.executable;
  });
  for (const path of drifted.slice(0, 20)) console.log(`pstack-opencode/${path}`);
  if (drifted.length > 0) {
    console.log(`pstack-opencode is out of date. Run \`${COMMAND}\` and commit the result.`);
    process.exit(1);
  }
  console.log("pstack-opencode is up to date.");
} else {
  rmSync(join(OUT, TREE), { recursive: true, force: true });
  rmSync(join(OUT, "README.md"), { force: true });
  rmSync(join(OUT, "LICENSE"), { force: true });
  rmSync(join(OUT, "LICENSE-cursor-team-kit"), { force: true });
  rmSync(join(OUT, "install.mjs"), { force: true });
  rmSync(join(OUT, "uninstall.mjs"), { force: true });
  for (const [path, { bytes, executable }] of files) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
    chmodSync(join(OUT, path), executable ? 0o755 : 0o644);
  }
  console.log(`${skillCount} skills rendered into pstack-opencode.`);
}
