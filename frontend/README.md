# ForwardOS frontend

This folder contains the browser app for ForwardOS, a planned progression-first habit experience. Its aim is to make personal progress fun and visible: users build habits, earn XP, and move through levels or milestones. Those features are not implemented yet; `src/App.jsx` currently renders the Vite starter page.

## Start developing

```sh
npm install
npm run dev
```

Vite prints the local development URL in the terminal. Available commands:

```sh
npm run build    # create a production build in dist/
npm run preview  # serve the production build locally
npm run lint     # run ESLint
```

## Source layout

- `src/main.jsx` mounts the React app and imports the global stylesheet.
- `src/App.jsx` contains the current page component.
- `src/App.css` and `src/index.css` contain page and global styles.
- `src/assets/` contains images and starter assets used by the page.
- `public/` contains static files served from the site root.
- `index.html` is the HTML entry document; `vite.config.js` configures Vite and the React plugin.

The frontend does not currently call the backend or define application routes. See the [repository README](../README.md) for the overall project status.
