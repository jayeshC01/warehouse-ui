# warehouse-ui

React + TypeScript UI for the warehouse management system, with Playwright end-to-end tests.

Supported Node.js: 20.19 or later.

## Start locally

```bash
npm install
VITE_API_BASE_URL=http://127.0.0.1:8000 npm start
```

`npm start` honours `HOST` and `PORT` (default `127.0.0.1:5173`). The API address is read from
`VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL` or `API_BASE_URL`, whichever is set first.

## Tests

```bash
npx playwright install chromium
npm test
```

`npm test` runs Playwright against the already-running UI at `UI_BASE_URL` (or `BASE_URL`) and writes a
JSON report to `PLAYWRIGHT_JSON_OUTPUT_FILE`. See `.env.example` for all variables.
