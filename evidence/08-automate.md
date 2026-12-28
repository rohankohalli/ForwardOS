# 08 — Automate

## Implemented automation

`.github/workflows/ci.yml` defines a GitHub Actions workflow for pushes and pull requests. It checks out the repository, configures Node.js 22, installs backend and frontend dependencies from their lockfiles, runs backend tests, runs frontend lint and production build, installs Chromium, and runs the Playwright flow.

## Evidence status

The workflow definition exists in the local working tree. It has not been pushed, so GitHub has not run it for this version. There is no CI run URL or green hosted check to include yet. After publishing, capture the run URL and result here.

## Local commands mirrored by CI

- Backend: `npm ci`, `npm test`
- Frontend: `npm ci`, `npm run lint`, `npm run build`
- Browser: `npx playwright install --with-deps chromium`, `npm run test:e2e`
