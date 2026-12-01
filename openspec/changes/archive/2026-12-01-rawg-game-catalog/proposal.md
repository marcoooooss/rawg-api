# Proposal

## Why

The current React/Vite project is only a starter screen and does not provide a way to discover games through RAWG. A useful catalog needs popular-game browsing, search, and game details, while keeping the RAWG API key out of the public browser bundle.

## What Changes

- Replace the starter screen with a React JavaScript app for browsing popular games, searching, and viewing a game's details.
- Add a Netlify Functions backend-for-frontend that calls RAWG without exposing its API key to the browser.
- Define safe rendering rules for API data and repository practices for local secrets and validation.

## Capabilities

### New Capabilities
- `game-discovery`: Browse popular games, search the catalog, and view game details through a React app and a serverless RAWG integration.

### Modified Capabilities

## Impact

- Frontend: replace the Vite starter UI and TypeScript entry points with the requested JavaScript/React experience.
- Backend: add serverless function(s) that validate supported requests and call RAWG using a server-side secret.
- Repository: document setup, keep local secrets out of version control, and add focused checks for the new behavior.
- Deployment: Netlify Functions and its server-side secret configuration.
