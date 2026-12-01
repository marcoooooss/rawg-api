# Tasks

## 1. Base Configuration and Security (Branch: `feature/api-security`)

- [ ] **Security Task 1:** Configure `.gitignore` (blocking `.env`) and create an empty `.env.example` (`RAWG_API_KEY=`) before the first `commit` containing API code.
- [ ] **1.1** Convert Vite/React starter entry points from TypeScript to JavaScript (`.js`/`.jsx`) and configure Netlify Functions and local routing (`netlify.toml`).
- [ ] **Security Task 2:** Implement the Netlify Functions (`popular`, `search/filters`, `detail`) reading `RAWG_API_KEY` from the server environment (`process.env.RAWG_API_KEY`), validating inputs, handling basic pagination, and explicitly managing HTTP errors (`401`, `429` rate limit).
- [ ] **1.2** Test serverless endpoints locally via `netlify dev` to verify successful responses, `401`/`429` error handling, and confirm the API key is never returned to the client.

## 2. Game Cards and Detail View (Branch: `feature/game-cards`)

- [ ] **2.1** Implement the popular games catalog view with pagination controls and loading, empty, and error states.
- [ ] **2.2** Create the modular game card component displaying cover image, title, Metacritic score, and platforms.
- [ ] **2.3** Implement the game detail view/modal (description, release date, rating, Metacritic score, genres, and platforms) ensuring safe rendering without `innerHTML` (XSS prevention) and validating HTTP/HTTPS URLs.

## 3. Search, Filters, and Final Audit (Branch: `feature/search-filters`)

- [ ] **3.1** Implement search by game title connected to the serverless endpoint.
- [ ] **3.2** Implement genre and platform filters combinable with catalog browsing and search.
- [ ] **Security Task 3:** Perform a personal code audit before pushing to GitHub (search the entire codebase and git history to ensure no real API key string is exposed, and audit dependencies with `npm audit`).
- [ ] **3.3** Run test suite, linter, and production build; inspect the live/local app with DevTools (`F12` -> Network) to confirm the browser bundle and network requests do not contain `RAWG_API_KEY`.