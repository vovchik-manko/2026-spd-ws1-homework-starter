# Evidence — TASK-7 whole-hours

- Revision: `4b65910cf32cdb08a5c53595d30d6be5a1d1ba64` (`git rev-parse HEAD`, working tree clean)
- Ran: 2026-12-02 23:46 EET, macOS 26.4, Node v22.18.0
- Who ran it: Claude Code (claude-sonnet-5-5), driven by @vovchik-manko

## `npm test`

```text

> ws1-homework-starter@0.1.0 test
> vitest run


 RUN  v5.1.0 /Users/v.manko/vs_code_gh_repos/2026-spd-ws1-homework-starter

(node:48124) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

 Test Files  1 passed (1)
      Tests  14 passed (14)
   Start at  23:46:08
   Duration  275ms (tests 40%, import 31%, transform 19%, worker 10%)
```

Exit code: 0

## `npm run typecheck`

```text

> ws1-homework-starter@0.1.0 typecheck
> tsc --noEmit
```

Exit code: 0

## Not verified

- `POST /api/tasks` over HTTP (422 and 201) was not run against a live server. The route is unchanged and only maps `RuleViolation` to 422; the unit tests cover the rule.
- Node version: run on v22.18.0; the CI workflow uses Node 24.
- The default vitest reporter prints counts, not test names. The test names are in `lib/tasks.test.ts`, block "estimateHours (TASK-7)".
