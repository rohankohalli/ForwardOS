# 01 — Understand

## Problem and intended change

The project owner wants people who dislike ordinary habit trackers to enjoy returning to record progress. The motivating idea is a sci-fi character that grows as the person follows through in real life. A log should contribute to visible progression rather than feel like isolated record keeping.

## Owner decisions captured

- The central loop is real action → habit log → XP and skill progression → visible character growth.
- Users set goals and connect good habits to a skill area. Initial skills are Strength, Focus, and Vitality.
- The interface should feel sci-fi, welcoming, and energetic, with a responsive web app first and a possible native app later.
- Avoid making this feel like a generic tracker. Character progression is the main product identity.
- Bad-habit tracking needs care. The first release uses a self-reported weekly check-in, without diagnosis, medical advice, or punitive loss.
- Pets/trees, social play, notifications, AI, and extra quest/currency systems were discussed but are not required for this first release.
- User feedback late in the build: the screen felt empty; make navigation clear; use the character as the center; remove unnecessary mission/expedition wording. Theme direction narrowed to Aurora Light and Deep Space Dark.

## Evidence source and limits

These are notes from the owner’s conversation with Codex, not results from interviews or external user research. No usability study or competitor research is represented as completed. The related implementation is in [CommandDeck.jsx](../frontend/src/components/CommandDeck.jsx), [NavigationSidebar.jsx](../frontend/src/components/NavigationSidebar.jsx), and [App.css](../frontend/src/App.css).
