# 07 — Ship

## Current state: pending

The source changes and evidence files are still local and uncommitted. Although `origin` is configured, no current change was pushed. There is no public URL for this build and no runnable release archive. Therefore the challenge Ship stage is not complete.

## Release checklist

- [ ] Review the final working tree and create the intended commit(s), preserving the challenge commit history.
- [ ] Push the public repository and verify that source, tests, `AGENTS.md`, and `evidence/` are visible.
- [ ] Configure production secrets and a managed MySQL database without checking secrets into Git.
- [ ] Use production-appropriate schema migrations instead of relying on development `sync()`.
- [ ] Deploy the app and verify signup/login, goal/habit creation, logging, XP persistence, logout, and mobile layout against the deployment.
- [ ] Publish the live URL or a runnable release with clean setup steps.
- [ ] Attach the final GitHub Actions run and a clean Playwright result to this pack.
- [ ] Confirm the public repository contains no private `/docs/` content, real user data, or credentials.

Do not replace these unchecked items with a claim of deployment. The challenge requires the public repository and live URL or runnable release.
