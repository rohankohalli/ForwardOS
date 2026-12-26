# ForwardOS

ForwardOS is intended to be a sci-fi progression game powered by real-life actions, not a conventional habit tracker with a game layer added on. Players build habits, log progress, earn XP, improve character skills, and advance through adaptive missions. The aim is to make real personal growth feel like meaningful progress in a game world. The current source is still a starter: the frontend displays the default Vite page and the backend entry file is empty.

## Repository layout

```text
ForwardOS/
├── frontend/   React 19 + Vite application
└── backend/    Node.js backend scaffold with Express and MySQL dependencies
```

See the [frontend README](frontend/README.md) for frontend commands and source layout.

## Run the frontend

```sh
cd frontend
npm install
npm run dev
```

Vite prints the local URL after it starts. Other frontend commands are `npm run build`, `npm run preview`, and `npm run lint`.

## Backend status

The backend package declares Express and `mysql2`, but `backend/src/index.js` is empty. There are no API routes or database connection settings yet, so there is no working backend to start. The package script named `test` runs Node in watch mode against that entry file; it does not run a test suite.

## Product direction

- Make progress feel fun, clear, and rewarding over time.
- Track both good habits to build and bad habits to reduce.
- Calculate XP from activity, with streak maintenance as an important factor.
- Increase the user's level as XP accumulates.
- Let habits improve related character skills, such as workouts increasing Strength.
- Ask players what they want to achieve, then adapt mini-missions to their habits, progress, and feedback instead of relying only on fixed quests.
- Raise suggested mission difficulty gradually as the player maintains a streak; ease it when they lose focus or fall behind.

## Platform plan

Start with a mobile-responsive web app, then consider a dedicated mobile app later. The first experience should make logging habits and checking progression easy on a phone browser.
- Set weekly or monthly limits for bad habits, with the allowed number decreasing over time.

Exact XP values, streak rules, time periods, and how goals or limits change are documented in local working notes. The public project documentation will focus on setup, architecture, and the challenge submission.
