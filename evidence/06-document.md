# 06 — Document

## Documentation artifacts

- Root `README.md`: product summary, local prerequisites/setup, demo seed instructions, commands, project layout, game rules, and security notes.
- `AGENTS.md`: contribution guardrails and out-of-scope features.
- `frontend/README.md`: frontend startup and API proxy notes.
- `backend/.env.example`: documented local database configuration placeholders. Demo login values are held by the local seed script rather than environment variables; the account password is stored in the database as a scrypt hash.
- `.gitignore`: excludes environment files, local planning docs under `/docs/`, and generated Playwright output.
- `evidence/`: this challenge lifecycle/evidence pack.

## Privacy handling

The owner said personal assessment material in `docs/` should remain private. Root `.gitignore` ignores `/docs/`. The evidence pack is written for a public repository and should not contain private journals, actual account data, or credentials. The demo values are synthetic test values, and the demo account is only created when the developer runs the local seed with a local database.

## Documentation check still needed

Before public submission, verify the setup instructions from a clean checkout and update any commands or screenshots that differ from the tested release. Keep `/docs/` private.
