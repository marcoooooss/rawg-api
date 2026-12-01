import {
  buildListParams,
  getQuery,
  jsonResponse,
  normalizeGameList,
  parseFilters,
  parsePage,
  requestRawg,
  requireGet,
} from '../lib/rawg.js'

export async function handler(event) {
  const methodError = requireGet(event)
  if (methodError) {
    return methodError
  }

  const query = getQuery(event)
  const pageResult = parsePage(query.page)
  if (pageResult.error) {
    return jsonResponse(400, { error: pageResult.error })
  }

  const filters = parseFilters(query)
  if (filters.error) {
    return jsonResponse(400, { error: filters.error })
  }

  const upstream = await requestRawg('games', {
    ...buildListParams(pageResult.page, filters),
    ordering: '-added',
  })
  if (upstream.error) {
    return upstream.error
  }

  const body = normalizeGameList(upstream.data, pageResult.page)
  return body
    ? jsonResponse(200, body, { 'Cache-Control': 'public, max-age=60' })
    : jsonResponse(502, { error: 'RAWG devolvió una lista de juegos no válida.' })
}
