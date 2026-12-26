# ForwardOS contributor instructions

## Project boundaries

- Keep progression and date calculations pure in `backend/src/rules/`. Do not import Express, Sequelize, or React into these modules.
- Keep API reads and writes scoped by the authenticated `userId`.
- Store XP and fuel changes as append-only `LedgerEvent` records. Write each ledger event and its cached balance update in the same Sequelize transaction.
- Give every award or reversal a stable idempotency key and preserve `rulesVersion` on ledger events.
- Keep account sessions in `httpOnly` cookies and require CSRF validation on state-changing authenticated routes.
- Keep the frontend responsive and split reusable screens and controls into `frontend/src/components/`.

## Product rules

- Good habits have a weekly target from 1 to 7 and allow one log per local date. Logs are limited to today or yesterday.
- The supported skills are Strength, Focus, and Vitality. Goals connect to one skill; good habits connect to one goal.
- XP is permanent during ordinary missed weeks. Correcting a mistaken log must use reversing ledger events; it must not delete history.
- Bad-habit weeks are self-reported after the week ends. Within-limit reviews can award fuel. They never remove XP or level progress.
- Missions and expeditions have stable IDs. A mission is completed through matching good-habit logs.
- Do not add LLM calls, pets/trees, social features, notifications, monthly bad-habit rules, diagnosis, medical labels, or custom skills without a product decision.

## Change discipline

- Make one focused change at a time and cover changed rules or API behavior with tests.
- Never weaken or delete a test to make an implementation pass.
- Ask before adding a dependency or changing a product rule.
- Never commit `.env`, credentials, personal notes, customer data, or confidential work.
- Run `cd backend && npm test` and `cd frontend && npm run lint && npm run build` for relevant changes.
