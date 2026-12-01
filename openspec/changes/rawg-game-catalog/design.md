# Design

## Context

See [proposal.md](./proposal.md) for motivation and [game-discovery spec](./specs/game-discovery/spec.md) for the behavior contract. The repository currently contains a React/Vite TypeScript starter with no backend or test script. The requested application is JavaScript, its RAWG credential must remain private, and Netlify is the selected serverless provider.

## Goals / Non-Goals

**Goals:**
- Keep the RAWG credential out of all browser-delivered assets and responses.
- Limit the server-side integration to the catalog operations the UI needs (popular games with pagination, search, genre/platform filtering, and game details).
- Make remote content safe to render (XSS prevention) and keep setup reproducible for contributors.

**Non-Goals:**
- User accounts, favorites, or persistence of user data.
- A general-purpose RAWG proxy or exposure of arbitrary upstream endpoints.

## Security Requirements (Architecture & Controls)

- **Secret Management (`.env` and `.gitignore`):** The `RAWG_API_KEY` must never be hardcoded in the source code, written in documentation files (`tasks.md`), or pushed to GitHub. It must be read exclusively from server-side environment variables (`.env` locally and Environment Variables in Netlify). The `.env` file must be blocked in `.gitignore`, and an empty `.env.example` template must be included in the repository.
- **XSS Prevention (HTML Injection):** When rendering descriptions, titles, or metadata from an external API into the DOM, using `innerHTML` or unsanitized `dangerouslySetInnerHTML` is strictly prohibited. The application must use safe React component rendering (`textContent` equivalent) and HTTP/HTTPS protocol validation for image and outbound link URLs.
- **Architecture Security (Pure Frontend vs. Backend/Proxy):** A pure frontend architecture is rejected because, even if `.env` is used locally, bundling the frontend for the browser exposes the API key in network requests visible in browser DevTools (`F12`). Therefore, a **Serverless Backend-for-Frontend architecture using Netlify Functions** (`/api/...` or `/.netlify/functions/...`) is implemented: the browser queries our same-origin serverless function, and the server appends `RAWG_API_KEY` to the upstream RAWG request, keeping the credential 100% hidden from end users.

## Decisions

### Use a serverless backend-for-frontend

The React app will call same-origin Netlify Functions for popular games (with pagination), search, genre/platform filters, and game details. Each endpoint will map to a supported RAWG operation; it will validate query parameters (search term, page, genre, platform, or game identifier), construct the upstream request itself, apply a finite timeout, and return a deliberate normalized response shape. Upstream errors (specifically HTTP `401` Unauthorized and `429` Too Many Requests) will become explicit non-success responses handled gracefully by the UI.

### Keep credentials in server configuration

The function will read `RAWG_API_KEY` from server-only environment variables (`process.env.RAWG_API_KEY`). It will never use a `VITE_`-prefixed variable (which Vite bundles into public client JS), embed a key in source, or return it from a function.

### Use explicit JavaScript modules and a small data boundary

The frontend will be converted from the TypeScript starter to JavaScript modules (`.js`/`.jsx`). Game cards will display cover image, title, Metacritic score, and supported platforms. The detail view will display description, release date, rating, Metacritic score, genres, and platforms.

### Render remote content as data

Game titles and descriptions will be rendered through normal React text children, not injected as HTML. Image and outbound-link URLs will be parsed and accepted only for HTTP or HTTPS.

## Risks / Trade-offs

- [Serverless routing and secret configuration can differ between local development and production] -> Verify the Netlify local workflow (`netlify dev`) and deployed function configuration before release.
- [RAWG rate limits (HTTP 429) or auth failures (HTTP 401) can interrupt browsing] -> Handle `401` and `429` status codes explicitly in the serverless function and surface actionable error states in the UI.
- [Remote data can contain malformed or unexpected fields] -> Normalize and validate fields at the server boundary, and validate media URLs before using them in the UI.