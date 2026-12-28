# 04 — Test

**Captured:** 28 Dec 2026 UTC, in the local Windows workspace.

## Results observed

| Check | Command | Observed result |
| --- | --- | --- |
| Backend unit/API tests | `cd backend; npm test` | Exit 0. Vitest: 5 files passed, 24 tests passed. Duration reported: 9.77 s. |
| Frontend lint | `cd frontend; npm run lint` | Exit 0; ESLint produced no findings. |
| Frontend production build | `cd frontend; npm run build` | Exit 0. Vite built 23 modules; output included `dist/index.html`, CSS, and JS bundles. |
| Browser flow | `cd backend; npm run test:e2e -- --timeout=6000 --reporter=list` with local Chrome and `PLAYWRIGHT_PORT=6420` | Playwright printed `ok 1 ... (1.7s)` for the signup → goal → habit → log → reload flow. The local runner then stalled during teardown and had to be interrupted; the suite did not return a clean exit code. Treat the browser test body as passed, but require CI to confirm process cleanup. |
| Patch whitespace / syntax | `git diff --check`; `node --check backend/src/seed/demo.js`; `node --check backend/playwright.config.js` | No diff-check or syntax errors observed. |

The Playwright flow initially exposed a stale test fixture: its mocked habit lacked `createdAt`, which the updated UI uses to calculate streak history. The fixture was fixed to include a timestamp, and the next run printed a passing test before the teardown stall.

## Not verified here

- The demo seed has not been executed against MySQL in this workspace.
- No live database account journey, production deployment, hosted browser test, or GitHub Actions run is claimed.
- Browser test teardown needs a clean run in CI or a local environment that exits normally.

Run the clean checks from a fresh checkout using the commands in the root [README](../README.md). Keep the CI log or screenshot here when the GitHub workflow has actually run.
