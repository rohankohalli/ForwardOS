# ForwardOS

ForwardOS turns real-life actions into sci-fi character progression. Set a goal, connect a good habit to a skill, log an action, and build a character who reflects that progress. Bad habits use an end-of-week check-in with no penalties.

The first release is a responsive web app. It includes account authentication, saved goals and habits, Strength/Focus/Vitality progression, a character profile, a local logbook, and two whole-page themes.

## Requirements

- Node.js 20.6 or newer
- MySQL 8.0 or newer
- npm

## Run locally

1. Create a MySQL database and user. For a local MySQL shell, an example is:

   ```sql
   CREATE DATABASE forwardos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'forwardos'@'localhost' IDENTIFIED BY 'choose-a-local-password';
   GRANT ALL PRIVILEGES ON forwardos.* TO 'forwardos'@'localhost';
   ```

2. Copy `backend/.env.example` to `backend/.env`. Fill in `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` for your local MySQL. Keep `.env` private. The example runs schema synchronization for local development (`DB_SYNC=true`).

3. Install and start the API:

   ```sh
   cd backend
   npm install
   npm run dev
   ```

   To create a local demo pilot with three goals, three skill-linked habits, a bad-habit check-in, and several weeks of XP history, run `npm run seed:demo` from `backend/`. The seed creates the synthetic local login `pilot-demo@example.test` / `ForwardOS-Local-Demo-2026!`; the database stores the password as a scrypt hash. The seed is safe to rerun. Do not use these demo credentials for a public production account.

4. In a second terminal, start the web app:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

5. Open <http://localhost:5080>. The Vite server proxies `/api` to the backend on port 3000.

## Commands

From `backend/`, `npm test` runs the unit and API tests, and `npm run test:e2e` runs the browser flow. On a new machine, install its browser once with `npx playwright install chromium`. From `frontend/`, `npm run lint` checks the source and `npm run build` creates the production bundle.

## Project layout

```text
backend/src/auth/       password hashing, sessions, and auth routes
backend/src/db/         MySQL connection and Sequelize models
backend/src/rules/      pure progression and date rules
backend/src/routes/     authenticated game API
backend/src/services/   transactional XP ledger
frontend/src/components/ mobile-first screens and reusable UI
frontend/src/lib/       same-origin API client
```

## Game rules and security

- Good habits have a weekly target from 1 to 7, award XP on a valid daily log, and can only be logged for today or yesterday in the account time zone.
- Goals grow Strength, Focus, or Vitality. Each good-habit log grows both total character XP and its linked skill.
- Bad-habit reviews happen after the week ends. They record a self-reported count and never remove XP or impose a penalty.
- XP ledger events are append-only, idempotent, tagged with a rules version, and written with their cached balance update in one database transaction.
- Passwords use Node’s scrypt hashing. Session tokens are stored as hashes, cookies are `httpOnly`, and state-changing requests require same-origin checks and a CSRF token.
- Game reads and writes are scoped to the signed-in user. The repository contains no real user data or credentials.

## Current limitations

Local schema creation uses Sequelize `sync()` for the first runnable build. A production deployment should use reviewed, versioned migrations and a deployment-specific secret configuration. The app has no external AI service, social features, notifications, or medical advice.
