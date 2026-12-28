# ForwardOS — Codex Evidence Pack

**Challenge target:** 29 Dec 2026 (from the project owner’s brief)  
**Workshop date:** 29 Nov 2026 (reported by the project owner; not independently verified)  
**Evidence captured:** 28 Dec 2026 UTC  
**Status:** Build and local checks are recorded. Public release and deployment are pending.

This pack contains records and artifacts for the eight challenge stages. It separates verified repository/test evidence from project-owner decisions recorded in the Codex conversation. It does not claim a deployment, public submission, live database run, or CI run that has not happened.

## Pack contents

| File | Stage / record | Evidence type |
| --- | --- | --- |
| [01-understand.md](./01-understand.md) | Understand | Brief and decisions recorded in the project conversation |
| [02-plan.md](./02-plan.md) | Plan | Agreed product scope, architecture, rules, and cut line |
| [03-build.md](./03-build.md) | Build | Repository implementation map and working tree state |
| [04-test.md](./04-test.md) | Test | Actual local command results and limitations |
| [05-review.md](./05-review.md) | Review | Product review decisions, fixes, and open risks |
| [06-document.md](./06-document.md) | Document | Documentation and privacy artifacts in the repository |
| [07-ship.md](./07-ship.md) | Ship | Release checklist; explicitly pending work |
| [08-automate.md](./08-automate.md) | Automate | Workflow definition and what has/has not run |
| [models-and-capabilities.md](./models-and-capabilities.md) | Models and Codex use | Model identity, app data models, and capability record |

## Submission status

- Source code, tests, `AGENTS.md`, and this pack exist in the local workspace.
- The implementation is recorded in focused local commits, but those commits have not been pushed. The public repository therefore does not yet contain this evidence pack.
- No live project URL or runnable release has been published.
- Local checks are recorded in [04-test.md](./04-test.md). A clean remote CI run is still needed.
- The database seed and full persisted-account journey have not been run against a configured MySQL instance in this workspace.

Do not submit this pack as proof of a completed ship stage until the items in [07-ship.md](./07-ship.md) are done.
