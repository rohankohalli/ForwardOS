# ForwardOS web client

This is the mobile-first React interface for ForwardOS. It uses the same-origin `/api` endpoints and keeps only the session CSRF token in memory; the authentication cookie is managed by the browser.

## Run

```sh
npm install
npm run dev
```

Open <http://localhost:5080>. Vite proxies API requests to `http://127.0.0.1:3000`; start the backend first and configure its `backend/.env` with local MySQL settings.

## Checks

```sh
npm run lint
npm run build
```

`src/App.jsx` owns the account and page state. Reusable screens live in `src/components/`, the API client is in `src/lib/api.js`, and shared colors and type tokens live in `src/styles/theme.css`.
