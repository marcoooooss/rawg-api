import { afterEach, describe, expect, it, vi } from 'vitest'
import { getGameFilterOptions, getPopularGames, getSearchResults } from './games.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('game API client', () => {
  it('serializes title, pagination, genre and platform filters as query parameters', async () => {
    const fetchMock = vi.fn().mockImplementation(
      async () => new Response(JSON.stringify({ results: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await getSearchResults({
      query: 'Hades & friends',
      page: 2,
      genres: ['action', 'role-playing-games-rpg'],
      platforms: ['4', '18'],
    })

    const [requestUrl] = fetchMock.mock.calls[0]
    const url = new URL(requestUrl, 'http://localhost')
    expect(url.pathname).toBe('/api/games/search')
    expect(url.searchParams.get('q')).toBe('Hades & friends')
    expect(url.searchParams.get('page')).toBe('2')
    expect(url.searchParams.get('genres')).toBe('action,role-playing-games-rpg')
    expect(url.searchParams.get('platforms')).toBe('4,18')
  })

  it('includes filters when browsing and requests the supported filter lists', async () => {
    const fetchMock = vi.fn().mockImplementation(
      async () => new Response(JSON.stringify({ results: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await getPopularGames({ page: 3, genres: ['indie'], platforms: ['4'] })
    await getGameFilterOptions()

    const popularUrl = new URL(fetchMock.mock.calls[0][0], 'http://localhost')
    expect(popularUrl.pathname).toBe('/api/games/popular')
    expect(popularUrl.searchParams.get('page')).toBe('3')
    expect(popularUrl.searchParams.get('genres')).toBe('indie')
    expect(popularUrl.searchParams.get('platforms')).toBe('4')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/games/filters')
  })
})
