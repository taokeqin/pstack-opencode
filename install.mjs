#!/usr/bin/env node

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
  ) + "\n",
);

console.log("pstack for opencode installed into " + dest);
console.log("Restart opencode, then type /poteto-mode or run /setup-pstack.");
console.log("Uninstall with: node uninstall.mjs " + (globalInstall ? "--global" : JSON.stringify(target)));
if (skipped > 0 && !force) console.log("Re-run with --force to overwrite the " + skipped + " skipped file(s).");
