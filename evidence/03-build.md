# 03 — Build

## Implemented work map

| Capability | Implementation |
| --- | --- |
| Account/authentication | `backend/src/auth/` |
| Database models and relationships | `backend/src/db/models.js` |
| Habit/date/progression rules | `backend/src/rules/` |
| Authenticated game API | `backend/src/routes/game.js` |
| XP ledger writes and reversal | `backend/src/services/ledger.js` |
| Character, goals, habit logging, logbook | `frontend/src/components/CommandDeck.jsx` |
| Navigation and sign out | `frontend/src/components/NavigationSidebar.jsx`, `frontend/src/App.jsx` |
| Aurora Light and Deep Space themes | `frontend/src/styles/themes.js`, `frontend/src/styles/theme.css`, `frontend/src/App.css` |
| Local demo data | `backend/src/seed/demo.js` |
| Browser flow | `backend/e2e/forwardos.spec.js` |
| CI workflow | `.github/workflows/ci.yml` |

## Build record

Codex edited the local working tree during this project session. The implementation work has since been organized into focused local commits. The evidence files are being added in a separate documentation commit. The repository has an `origin` remote configured, but no push was performed.

## Product behavior visible in the build

The main page brings the character, skill progress, goals, weekly habit progress, and logbook into one flow. Habit actions update XP and linked skill progress. Forms allow a pilot to add goals and good/bad habits. The theme picker applies a whole-page theme. The local seed creates sample history for a demo account when a developer supplies local database configuration.

The app does not include an AI feature. Progression is deterministic. See [models-and-capabilities.md](./models-and-capabilities.md) for the distinction between the Codex model and application data models.
