import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'vitest'
import { handler as popularHandler } from '../functions/popular.js'
import {
  parseFilters,
  parseGameId,
  parsePage,
  parseSearchQuery,
  requestRawg,
} from './rawg.js'

const TEST_API_KEY = 'test-only-not-a-real-key'
const originalApiKey = process.env.RAWG_API_KEY
const originalFetch = globalThis.fetch

beforeEach(() => {
  process.env.RAWG_API_KEY = TEST_API_KEY
})

afterEach(() => {
  if (originalApiKey === undefined) {
    delete process.env.RAWG_API_KEY
  } else {
    process.env.RAWG_API_KEY = originalApiKey
  }
  globalThis.fetch = originalFetch
})

test('validates pagination, filters, search text, and game identifiers', () => {
  assert.deepEqual(parsePage(undefined), { page: 1 })
  assert.equal(parsePage('0').error !== undefined, true)
  assert.equal(parsePage('501').error !== undefined, true)
  assert.deepEqual(parseFilters({ genres: 'action,rpg', platforms: '4,18' }), {
    genres: ['action', 'rpg'],
    platforms: ['4', '18'],
  })
  assert.equal(parseFilters({ genres: '../games' }).error !== undefined, true)
  assert.equal(parseFilters({ platforms: '9999999999999999999' }).error !== undefined, true)
  assert.deepEqual(parseSearchQuery('  hollow knight  '), { search: 'hollow knight' })
  assert.equal(parseSearchQuery(' ').error !== undefined, true)
  assert.deepEqual(parseGameId('3498'), { id: 3498 })
  assert.equal(parseGameId('1/../2').error !== undefined, true)
})

test('returns an explicit configuration error without calling RAWG when the key is absent', async () => {
  let fetchCalls = 0
  const result = await requestRawg('games', {}, {
    apiKey: '',
    fetchImpl: async () => {
      fetchCalls += 1
      throw new Error('fetch should not run')
    },
  })

  assert.equal(result.error.statusCode, 503)
  assert.equal(fetchCalls, 0)
  assert.doesNotMatch(result.error.body, /test-only-not-a-real-key/)
})

test('maps RAWG authentication and rate-limit errors to safe responses', async () => {
  for (const [status, expected, message] of [
    [401, '401', 'La clave de RAWG no es válida.'],
    [429, '429', 'RAWG está limitando las solicitudes. Inténtalo más tarde.'],
  ]) {
    const result = await requestRawg('games', {}, {
      apiKey: TEST_API_KEY,
      fetchImpl: async () => new Response('upstream error', {
        status: Number(status),
        headers: { 'Retry-After': '12' },
      }),
    })

    assert.equal(String(result.error.statusCode), expected)
    assert.match(result.error.body, new RegExp(message))
    assert.doesNotMatch(result.error.body, new RegExp(TEST_API_KEY))
  }
})

test('normalizes popular results without forwarding RAWG pagination URLs or credentials', async () => {
  globalThis.fetch = async (input) => {
    const upstreamUrl = new URL(input)
    assert.equal(upstreamUrl.searchParams.get('key'), TEST_API_KEY)
    assert.equal(upstreamUrl.searchParams.get('ordering'), '-added')
    return new Response(JSON.stringify({
      count: 21,
      next: `https://api.rawg.io/api/games?key=${TEST_API_KEY}&page=2`,
      results: [{
        id: 3498,
        name: 'Grand Theft Auto V',
        background_image: 'https://media.rawg.io/gta.jpg',
        metacritic: 92,
        rating: 4.5,
        parent_platforms: [{ platform: { id: 4, name: 'PC', slug: 'pc' } }],
      }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }

  const response = await popularHandler({
    httpMethod: 'GET',
    queryStringParameters: { page: '1' },
  })
  const body = JSON.parse(response.body)

  assert.equal(response.statusCode, 200)
  assert.equal(body.hasNextPage, true)
  assert.equal(body.results[0].name, 'Grand Theft Auto V')
  assert.deepEqual(body.results[0].platforms, [{ id: 4, name: 'PC', slug: 'pc' }])
  assert.doesNotMatch(response.body, new RegExp(TEST_API_KEY))
})
