#!/usr/bin/env node
// owner: @vovchik-manko · why: applied migrations must never be edited; a rule is advice, this hook blocks the edit · review-by: 2027-03-31
// PreToolUse hook. Reads the tool call as JSON on stdin. Exit 2 blocks the call; stderr is shown as the reason.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { relative, resolve } from "node:path";

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);

let payload;
try {
  // Strip a UTF-8 BOM, which JSON.parse rejects.
  payload = JSON.parse(Buffer.concat(chunks).toString("utf8").replace(/^\uFEFF/, ""));
} catch {
  process.exit(0); // not a tool payload we understand: do not block
}

const filePath = payload?.tool_input?.file_path ?? payload?.tool_input?.notebook_path;
if (typeof filePath !== "string") process.exit(0);

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const absolute = resolve(projectDir, filePath);
const relativePath = relative(projectDir, absolute).split("\\").join("/");

// macOS and Windows file systems ignore case, so compare lowercased paths.
const lowered = relativePath.toLowerCase();
const isMigration = lowered.startsWith("db/migrations/") && lowered.endsWith(".sql");
if (!isMigration) process.exit(0);

// A migration is applied history once git tracks it. A new, untracked file may still be written.
function isApplied() {
  try {
    const tracked = execFileSync("git", ["ls-files", "--", "db/migrations"], { cwd: projectDir, encoding: "utf8" });
    return tracked.split("\n").some((name) => name.toLowerCase() === lowered);
  } catch {
    return existsSync(absolute); // no git available: treat any existing file as applied
  }
}

if (isApplied()) {
  process.stderr.write(
    `Blocked: ${relativePath} is an existing migration. Applied migrations are immutable. ` +
      "Add a new file in db/migrations/ with the next number instead.\n",
  );
  process.exit(2);
}

process.exit(0);
