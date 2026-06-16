# frontend_react

React frontend for displaying Boca Juniors articles.

## Environment variables

These are expected to be present (already provided via `.env` in this project):

- `REACT_APP_API_BASE` (preferred) or `REACT_APP_BACKEND_URL`: base URL for the backend API.

## Run locally

```bash
npm install
npm start
```

## Search + category filter

The feed supports:
- Free-text search (matches title/summary/content/etc.)
- Category selection (derived from `article.category` with fallbacks)
- Combined filtering (both search + category)
