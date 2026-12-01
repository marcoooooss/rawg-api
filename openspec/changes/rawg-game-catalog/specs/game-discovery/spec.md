# Spec Delta

## Purpose

Lets visitors discover popular video games, search the RAWG catalog, and inspect an individual game's details through a web application that protects upstream credentials and renders remote data safely.

## ADDED Requirements

### Requirement: Browse popular games
The application SHALL present a browsable collection of popular games obtained through its server-side RAWG integration.

#### Scenario: Catalog loads successfully
- **WHEN** a visitor opens the game catalog and the service returns popular games
- **THEN** the application displays the returned games as selectable entries

### Requirement: Search for games
The application SHALL let visitors search the RAWG catalog and present matching games or an explicit empty result.

#### Scenario: Search returns matches
- **WHEN** a visitor submits a non-empty search query and matching games are returned
- **THEN** the application displays the matching games as selectable entries

#### Scenario: Search returns no matches
- **WHEN** a visitor submits a non-empty search query and no games match
- **THEN** the application communicates that no results were found

### Requirement: View game details
The application SHALL display an individual game's available detail information when a visitor selects that game.

#### Scenario: Selected game details load
- **WHEN** a visitor selects a game and its detail data is returned
- **THEN** the application displays the returned details for that game

### Requirement: Keep the RAWG API key server-side
The system SHALL make RAWG requests through its server-side integration and SHALL NOT expose the API key in browser-delivered code, responses, or assets.

#### Scenario: Browser requests catalog data
- **WHEN** the browser requests popular, search, or detail data
- **THEN** the server-side integration calls RAWG using a server-managed API key and returns data without disclosing that key

#### Scenario: API key is unavailable
- **WHEN** the server-side integration is not configured with a RAWG API key
- **THEN** it returns an explicit service error without forwarding an unauthenticated upstream request

### Requirement: Safely render remote game data
The application SHALL treat text returned by RAWG as data rather than executable markup and SHALL only use HTTP or HTTPS URLs for remote images and links.

#### Scenario: Remote text contains markup
- **WHEN** a game title or description contains markup-like content
- **THEN** the application displays it as text and does not execute or interpret it as HTML

#### Scenario: Remote media URL uses an unsupported scheme
- **WHEN** a game image or link has a scheme other than HTTP or HTTPS
- **THEN** the application does not navigate to or load that URL

### Requirement: Communicate request states
The application SHALL communicate when catalog, search, or detail data is loading or when a request fails.

#### Scenario: Data request fails
- **WHEN** a catalog, search, or detail request fails
- **THEN** the application displays an error state instead of presenting the request as successful

## Functional Requirements (Extended)
- **Catalog & Pagination:** Display popular games with pagination controls (`page` parameter).
- **Game Cards:** Each card must display the game cover image, title, Metacritic score, and available platforms.
- **Search & Filters:** Users must be able to search games by name and filter results by genre and platform.
- **Game Detail:** Selecting a game displays its full detail sheet (description, release date, rating, Metacritic score, genres, platforms).

## Security Requirements
- **Secret Management (`.env` and `.gitignore`):** The RAWG `API_KEY` must never be hardcoded in source code or committed to GitHub. It must be read from environment variables (`.env`) ignored by `.gitignore`, with an empty `.env.example` template provided.
- **XSS Prevention:** Raw HTML injection via `innerHTML` is prohibited for external API data; safe React text rendering (`textContent` behavior) and URL protocol validation (`http:` / `https:`) must be used.
- **HTTP Error Handling:** The API boundary must explicitly catch and handle HTTP `401` (invalid/missing key) and `429` (rate limit exceeded) responses, presenting clear feedback to the user without exposing server internals.