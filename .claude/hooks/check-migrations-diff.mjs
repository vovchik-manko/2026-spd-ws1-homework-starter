#!/usr/bin/env node
// owner: @vovchik-manko · why: Bash can edit files without passing the Edit/Write hook; this catches a changed or deleted migration afterwards · review-by: 2027-03-31
// PostToolUse hook for Bash. It cannot undo the command, but exit 2 shows the message to the agent so it reverts.
import { execFileSync } from "node:child_process";

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

let diff;
try {
  diff = execFileSync("git", ["diff", "--name-status", "HEAD", "--", "db/migrations"], {
    cwd: projectDir,
    encoding: "utf8",
  });
} catch {
  process.exit(0); // not a git checkout: nothing to compare
}

const touched = diff
  .split("\n")
  .filter((line) => /^[MD]\s/.test(line))
  .map((line) => line.split(/\s+/).slice(1).join(" "));

if (touched.length > 0) {
  process.stderr.write(
    `Applied migration changed or deleted: ${touched.join(", ")}. Applied migrations are immutable. ` +
      `Revert with: git checkout HEAD -- ${touched.join(" ")}, then add a new migration file instead.\n`,
  );
  process.exit(2);
}

process.exit(0);
