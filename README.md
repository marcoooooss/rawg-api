# RAWG / PLAY

React application for browsing popular games, searching RAWG, filtering by genre and platform, and viewing game details.

The browser talks only to this app's Netlify Functions. The RAWG API key stays in the server environment and is never bundled into the frontend.

## Requirements

- Node.js 22.12 or later
- npm
- A RAWG API key
- Netlify CLI (installed as a project development dependency)

## Local setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` and set `RAWG_API_KEY` to your own key. `.env` is ignored by Git. Never prefix this server secret with `VITE_`.
3. Start the frontend and functions together:

   ```sh
   npm run dev
   ```

4. Open <http://localhost:8888>.

Do not commit `.env` or paste a real API key into source, documentation, browser configuration, issues, or logs.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run Netlify Functions and the Vite app locally |
| `npm test` | Run unit and UI tests |
| `npm run lint` | Run ESLint |
| `npm run build` | Create the production frontend bundle |
| `npm run preview` | Preview the production frontend bundle |

## Application API

All routes are same-origin and accept `GET` requests:

| Route | Query parameters | Purpose |
| --- | --- | --- |
| `/api/games/popular` | `page`, optional comma-separated `genres` and `platforms` | Browse popular games |
| `/api/games/search` | `q`, `page`, optional comma-separated `genres` and `platforms` | Search games by title |
| `/api/games/filters` | — | Load available genre and platform filters |
| `/api/games/:id` | — | Load a game's details |

The functions validate inputs, limit upstream operations to these routes, normalize RAWG data, and handle missing configuration, upstream authentication failures, and rate limits with explicit HTTP responses.

## Deploying to Netlify

Connect the repository to Netlify and use the committed `netlify.toml` build and function configuration. Set `RAWG_API_KEY` in the site's server-side environment variables; do not expose it through build-time client variables. Deploy, then verify the catalog and function routes from the deployed site.
