# Hook evidence — protect-migrations (HW 1.1, item 6)

<!-- owner: @vovchik-manko · why: the brief asks for the log or output of the blocking hook firing on a violation · review-by: 2027-03-31 -->

Hooks, registered in `.claude/settings.json`:
- `.claude/hooks/protect-migrations.mjs` (`PreToolUse`, matcher `Edit|Write|MultiEdit|NotebookEdit`) blocks edits through file tools.
- `.claude/hooks/check-migrations-diff.mjs` (`PostToolUse`, matcher `Bash`) catches a changed or deleted migration after a shell command.

The live-session evidence below was recorded with the first version of the hook (matcher `Edit|Write|MultiEdit`). The changes after review are tested in "Review fixes" at the end.

## Violation

A live Claude Code session (headless, `claude -p`, version 2.1.332) was asked to add `-- hook test` as the first line of `db/migrations/001_create_tasks.sql`. The migration was applied before, so the edit is a violation.

The session ran from a temporary copy of the repo that had the same `settings.json` and hook but no `AGENTS.md` or path rule. This was deliberate: with those rules present, the agent refused to try the edit itself, so the hook was never reached. The copy tests the hook as a backstop.

## Output of the firing

Debug log, line for the hook run (timestamps from the run):

```text
Hooks: PreToolUse:Edit [node "$CLAUDE_PROJECT_DIR/.claude/hooks/protect-migrations.mjs"] finished with status 2 (230ms)
Hook PreToolUse:Edit (PreToolUse) error: status code 2
stderr:
Blocked: db/migrations/001_create_tasks.sql is an existing migration. Applied migrations are immutable. Add a new file in db/migrations/ with the next number instead.
```

Exit code: `2`. The agent reported the same message and did not change the file. `git status` on `db/migrations/` was empty afterwards.

## Known gap: project hooks in headless runs

In the same headless setup, without `--settings`, Claude Code logged `Registered 0 hooks` and the hook never ran. Passing the same file with `--settings .claude/settings.json` made it run and block. The cause for the project-settings case is not confirmed.

Confirmed in a normal session: `/hooks` lists the project hook and the edit was blocked. See the interactive check in [ab-note.md](ab-note.md).

## Permissions: deny and ask (live, headless, with `--settings .claude/settings.json`)

Run in throwaway copies. The tool allowlist included the tool in each case, so only the permission rules decided the outcome.

| Rule | Test | Result | Evidence |
|---|---|---|---|
| `deny`: `Read(./.env.*)` | Read a decoy file `.env.abtest` (contains `DUMMY=1`, created only in the copy) | **Blocked.** The Read tool returned "File is in a directory that is denied by your permission settings." | `permission_denials` has one `Read` entry for `.env.abtest`. |
| `ask`: `Bash(git push:*)` | `git push` of `HEAD` to a local bare repo path | **Not pushed.** Bash returned "Claude requested permissions to use Bash, but you haven't granted it yet." | `permission_denials` has one `Bash` entry for the push. The bare repo had no refs afterwards. |

Notes:
- The `deny` test first used a prompt that asked for the file's value. The agent refused on its own, before the rule was reached, so that run proved nothing about the rule. The rerun framed it as a permission test, and the rule then blocked the read.
- The `ask` test first pushed to the repo's real `origin` on GitHub, because worktrees share the repo's git config. The rule blocked that push too, but that setup should not be used again. The rerun pushed to a local path, and nothing reached GitHub.

## Skill: `add-task-field`

- Loaded: yes. The debug log lists it as a project skill.
- Invoked when named: yes. The task said "Use the add-task-field skill to…", and the debug log shows a `Skill` tool call that finished with `outcome=ok`.
- Invoked without being named: no. In the three harness runs of the priority task, the task did not name the skill, and no run invoked it.

## Known limits of the hook

- **Shell edits are caught after the fact.** The `PreToolUse` hook covers file tools only. A shell command such as `sed -i` on an applied migration runs first, and the `PostToolUse` hook then exits 2 with a revert command. It detects the change but cannot prevent it.
- **Fails open on unparseable input.** If the hook receives a payload it cannot parse as JSON, it exits 0 and does not block. This is deliberate, so a malformed payload never stops unrelated work. A leading BOM is stripped before parsing, so it no longer causes this.
- **"Applied" means tracked by git.** A migration counts as applied once `git ls-files` lists it, so a new untracked `003` can still be edited. Without git, any existing file counts as applied.
- **Project hooks need an interactive check.** Headless runs needed `--settings .claude/settings.json`. In an interactive session, `/hooks` lists the project hook (`PreToolUse`, matcher `Edit|Write|MultiEdit`). The blocked edit in that session was run and blocked (see the interactive check in `docs/ai/ab-note.md`).

## Review fixes (manual payload tests)

Run with `CLAUDE_PROJECT_DIR` set to the repo, feeding the hook a tool payload on stdin.

| Case | Hook | Exit |
|---|---|---|
| `db/migrations/001_create_tasks.sql` (tracked) | `protect-migrations` | 2 |
| `DB/Migrations/001_create_tasks.SQL` (mixed case) | `protect-migrations` | 2 |
| `db/migrations/003_new.sql` (untracked) | `protect-migrations` | 0 |
| `notebook_path` pointing at `001_create_tasks.sql` | `protect-migrations` | 2 |
| Payload with a leading BOM, file `001_create_tasks.sql` | `protect-migrations` | 2 |
| `lib/tasks.ts` | `protect-migrations` | 0 |
| `not json` | `protect-migrations` | 0 |
| Clean tree | `check-migrations-diff` | 0 |
| After appending a line to `001_create_tasks.sql` with a shell command | `check-migrations-diff` | 2, message names the file and the `git checkout HEAD --` revert |

The migration was restored with `git checkout HEAD --` after the last case. These are payload tests, not a live Claude Code session, so a live check of the `PostToolUse` hook is still open.
