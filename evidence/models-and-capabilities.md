# Models and Codex capabilities used

## Codex model record

| Item | Record |
| --- | --- |
| Model | GPT-6, as identified by the Codex runtime for this coding session. |
| Reasoning effort | Not provided in the retained session evidence available to this pack. Do not guess. |
| Use | Repository understanding, product planning with the owner, implementation, documentation, and running checks. |
| External AI models in the app | None. ForwardOS does not call a hosted LLM or other generative model. |

This is a truthful session record, not a full export of Codex telemetry. If the submission form requires the exact reasoning effort, retrieve that setting from the original Codex session history before filling it in.

## Codex capabilities exercised

- Read and map an existing multi-package codebase.
- Apply owner feedback to product scope and UI structure.
- Implement frontend/backend behavior and automated tests.
- Seed deterministic synthetic local demo data.
- Run backend tests, frontend lint/build, and a Playwright flow.
- Write setup, agent guidance, lifecycle evidence, and GitHub Actions automation.

## Application data models

These are Sequelize persistence models and are not AI models:

- `User`, `UserSession`
- `Goal`, `Habit`, `HabitLog`
- `PlayerState`, `SkillProgress`
- `LedgerEvent`

Implementation: `backend/src/db/models.js`. XP calculations are deterministic rules in `backend/src/rules/`; ledger writes are implemented in `backend/src/services/ledger.js`.
