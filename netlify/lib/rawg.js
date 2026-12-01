const RAWG_API_BASE_URL = 'https://api.rawg.io/api/'
const PAGE_SIZE = 20
const MAX_PAGE = 500
const REQUEST_TIMEOUT_MS = 10000
const FILTER_VALUE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function jsonResponse(statusCode, body, headers = {}) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
    body: JSON.stringify(body),
  }
}

export function getQuery(event) {
  return event.queryStringParameters ?? {}
}

export function requireGet(event) {
  if (event.httpMethod === 'GET') {
    return null
  }

  return jsonResponse(405, { error: 'Método no permitido.' }, { Allow: 'GET' })
}

export function parsePage(value) {
  if (value === undefined) {
    return { page: 1 }
  }

  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    return { error: 'El número de página no es válido.' }
  }

  const page = Number(value)
  if (!Number.isSafeInteger(page) || page > MAX_PAGE) {
    return { error: 'El número de página está fuera del rango permitido.' }
  }

  return { page }
}

export function parseFilters(query) {
  const genres = parseFilterList(query.genres, FILTER_VALUE_PATTERN)
  if (genres.error) {
    return { error: 'El filtro de géneros no es válido.' }
  }

  const platforms = parseFilterList(query.platforms, /^\d+$/)
  if (
    platforms.error ||
    platforms.values.some((id) => !Number.isSafeInteger(Number(id)) || Number(id) < 1)
  ) {
    return { error: 'El filtro de plataformas no es válido.' }
  }

  return { genres: genres.values, platforms: platforms.values }
}

export function parseSearchQuery(value) {
  if (typeof value !== 'string') {
    return { error: 'Escribe un término para buscar.' }
  }

  const search = value.trim()
  if (search.length < 1 || search.length > 100) {
    return { error: 'El término de búsqueda debe tener entre 1 y 100 caracteres.' }
  }

  return { search }
}

export function parseGameId(value) {
  if (!/^[1-9]\d*$/.test(value ?? '')) {
    return { error: 'El identificador del juego no es válido.' }
  }

  const id = Number(value)
  if (!Number.isSafeInteger(id)) {
    return { error: 'El identificador del juego no es válido.' }
  }

  return { id }
}

function parseFilterList(value, pattern) {
  if (value === undefined || value === '') {
    return { values: [] }
  }

  if (typeof value !== 'string') {
    return { error: true }
  }

  const values = value.split(',').map((item) => item.trim())
  if (
    values.length > 20 ||
    values.some((item) => item.length === 0 || !pattern.test(item))
  ) {
    return { error: true }
  }

  return { values }
}

function upstreamErrorResponse(statusCode, retryAfter) {
  if (statusCode === 401) {
    return jsonResponse(401, { error: 'La clave de RAWG no es válida.' })
  }

  if (statusCode === 429) {
    return jsonResponse(
      429,
      { error: 'RAWG está limitando las solicitudes. Inténtalo más tarde.' },
      { 'Retry-After': retryAfter || '60' },
    )
  }

  if (statusCode === 404) {
    return jsonResponse(404, { error: 'No se encontró el recurso solicitado.' })
  }

  return jsonResponse(502, { error: 'No se pudo obtener la información de RAWG.' })
}

export async function requestRawg(path, params = {}, options = {}) {
  const apiKey = options.apiKey ?? process.env.RAWG_API_KEY
  if (typeof apiKey !== 'string' || apiKey.trim().length === 0) {
    return {
      error: jsonResponse(503, { error: 'El servicio de juegos no está configurado.' }),
    }
  }

  const url = new URL(path, RAWG_API_BASE_URL)
  url.searchParams.set('key', apiKey)
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(name, String(value))
    }
  }

  let upstream
  try {
    upstream = await (options.fetchImpl ?? fetch)(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      return { error: jsonResponse(504, { error: 'La solicitud a RAWG tardó demasiado.' }) }
    }

    console.error('RAWG request failed:', error?.name ?? 'UnknownError')
    return { error: jsonResponse(502, { error: 'No se pudo conectar con RAWG.' }) }
  }

  if (!upstream.ok) {
    return {
      error: upstreamErrorResponse(
        upstream.status,
        upstream.headers.get('Retry-After'),
      ),
    }
  }

  let data
  try {
    data = await upstream.json()
  } catch {
    return { error: jsonResponse(502, { error: 'RAWG devolvió una respuesta no válida.' }) }
  }

  if (data === null || typeof data !== 'object') {
    return { error: jsonResponse(502, { error: 'RAWG devolvió una respuesta no válida.' }) }
  }

  return { data }
}

export function buildListParams(page, filters) {
  return {
    page,
    page_size: PAGE_SIZE,
    genres: filters.genres.join(',') || undefined,
    platforms: filters.platforms.join(',') || undefined,
  }
}

export function normalizeGameList(data, page) {
  if (!Array.isArray(data.results) || !Number.isFinite(data.count)) {
    return null
  }

  const results = data.results
    .map(normalizeGame)
    .filter((game) => game !== null)

  return {
    count: data.count,
    page,
    pageSize: PAGE_SIZE,
    hasNextPage: page * PAGE_SIZE < data.count,
    results,
  }
}

export function normalizeGameDetails(data) {
  const game = normalizeGame(data)
  if (!game) {
    return null
  }

  return {
    ...game,
    description: typeof data.description_raw === 'string'
      ? data.description_raw
      : typeof data.description === 'string'
        ? data.description
        : '',
    website: normalizeHttpUrl(data.website),
  }
}

export function normalizeOptions(data) {
  if (!Array.isArray(data.results)) {
    return null
  }

  return data.results
    .filter((option) => Number.isSafeInteger(option?.id) && typeof option.name === 'string')
    .map(({ id, name, slug }) => ({ id, name, slug: typeof slug === 'string' ? slug : '' }))
}

export function normalizeHttpUrl(value) {
  if (typeof value !== 'string' || value.length === 0) {
    return null
  }

  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

function normalizeGame(game) {
  if (
    game === null ||
    typeof game !== 'object' ||
    !Number.isSafeInteger(game.id) ||
    typeof game.name !== 'string'
  ) {
    return null
  }

  return {
    id: game.id,
    name: game.name,
    slug: typeof game.slug === 'string' ? game.slug : '',
    backgroundImage: normalizeHttpUrl(game.background_image),
    metacritic: Number.isFinite(game.metacritic) ? game.metacritic : null,
    rating: Number.isFinite(game.rating) ? game.rating : null,
    released: typeof game.released === 'string' ? game.released : null,
    genres: normalizeNamedItems(game.genres),
    platforms: normalizePlatforms(game.platforms ?? game.parent_platforms),
  }
}

function normalizeNamedItems(items) {
  if (!Array.isArray(items)) {
    return []
  }

  return items
    .map((item) => item?.platform ?? item)
    .filter((item) => Number.isSafeInteger(item?.id) && typeof item.name === 'string')
    .map(({ id, name, slug }) => ({ id, name, slug: typeof slug === 'string' ? slug : '' }))
}

function normalizePlatforms(items) {
  return normalizeNamedItems(items)
}
