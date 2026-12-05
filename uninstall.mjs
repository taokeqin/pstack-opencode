#!/usr/bin/env node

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
