# 02 — Plan

## First-release scope

**Included:** email/password accounts, goals, good and bad habits, dated logging, XP, Strength/Focus/Vitality levels, character progression, a logbook, two whole-page themes, a local demo seed, automated tests, setup documentation, and CI configuration.

**Deferred:** AI recommendations, social features, pets/trees, notifications, missions, expeditions, fuel/currency, custom skills, monthly bad-habit limits, and medical or addiction guidance.

## Architecture decisions

- React/Vite responsive frontend; Express/Node API; MySQL with Sequelize.
- Pure progression/date rules live in `backend/src/rules/`.
- XP is represented by append-only ledger events; the event and cached balance update are transactionally coupled. Reversals are new events.
- Account-scoped reads and writes, password hashing, `httpOnly` session cookies, same-origin checks, and CSRF tokens protect account flows.
- Stable user-defined goal and habit records drive progress. The browser does not invent XP awards.

## Agreed rules carried into implementation

- Good habits have a weekly target and can be logged today or yesterday in the account’s time zone.
- A valid good-habit log awards XP and applies progress to its linked skill.
- Weekly streaks affect the multiplier, with a cap; a missed week reduces the streak value but never removes already-earned XP.
- Undoing a mistaken good-habit log appends a reversing XP event. Missed weeks do not reverse XP.
- A bad-habit week is reviewed after it ends. It is self-reported and has no penalty.

The authoritative implemented logic is in `backend/src/rules/` and `backend/src/routes/game.js`. This plan records the agreed release direction; consult code and tests for exact edge-case behavior.

## Cut line

When time is short, preserve authentication, character progression, persistent logging, core tests, deployment documentation, and the evidence pack. Keep secondary habit features small. This reflects the owner’s request to deliver a strong web prototype by the challenge date.

## Initial free hosting plan

The owner chose a $0 first deployment: Vercel Hobby for the frontend and API, plus a separate MySQL-compatible managed database. TiDB Cloud Starter MySQL-compatible mode is the current candidate; it must be checked against Sequelize and deployment connectivity. Keep the TiDB monthly spending limit at zero so quota exhaustion blocks connections instead of incurring usage charges. Vercel Hobby is for personal/non-commercial use. This plan has not yet been provisioned or deployed.
