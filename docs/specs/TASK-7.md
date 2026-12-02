# Spec — TASK-7 Estimates in whole hours

Ticket: [docs/tickets/TASK-7.md](../tickets/TASK-7.md) · Draft: Claude Code (claude-sonnet-5-5) · Approved by @vovchik-manko on 2026-12-02

## Behaviour

`createTask` in `lib/tasks.ts` validates `estimateHours`:

- **Omitted** (`undefined`): allowed. The task is stored with `estimateHours: null`.
- **Present**: must be a JS `number`, an integer, and `1 <= n <= 40`. Anything else throws
  `RuleViolation("estimateHours must be a whole number 1..40")` and nothing is stored.

`POST /api/tasks` already maps `RuleViolation` to **422** and a created task to **201**, so the route does not change.

## Decisions the ticket leaves open

| Input | Result | Why |
|---|---|---|
| `null` | rejected | "when present" means a value was sent; `null` is not a whole number. Only an omitted field means "no estimate". |
| `NaN`, `Infinity`, `-1`, `0`, `41` | rejected | not an integer in 1..40 |
| `"3"`, `""`, `"abc"` | rejected | no coercion; the type must be `number` |
| `1.0` | accepted | JSON cannot tell it from `1`, and it is a whole number |

## Acceptance criteria

1. `1` and `40` are accepted.
2. `0`, `41`, `1.5`, `"3"` and `"abc"` are rejected with `estimateHours must be a whole number 1..40`.
3. `POST /api/tasks` answers 422 for a rejected estimate and 201 for an accepted one (unchanged route code).
4. A task without `estimateHours` is created with `estimateHours: null`.
5. A rejected estimate stores no row.

## Tests (`lib/tasks.test.ts`)

- accepts `1` (lower boundary)
- accepts `40` (upper boundary)
- rejects `0`, `41`, `1.5`, `"3"`, `"abc"` with the exact message
- rejects `null` (decision above)
- rejected input leaves the table empty
- omitted estimate gives `estimateHours: null`

## Non-goals

- No database migration; the column check stays as it is.
- No UI change.
- No change to titles or status transitions.
- No change to `app/api/tasks/route.ts`.
- No route-level test: the route only translates `RuleViolation` to 422 and is unchanged.
