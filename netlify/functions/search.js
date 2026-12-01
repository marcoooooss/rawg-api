import {
  buildListParams,
  getQuery,
  jsonResponse,
  normalizeGameList,
  parseFilters,
  parsePage,
  parseSearchQuery,
  requestRawg,
  requireGet,
} from '../lib/rawg.js'

export async function handler(event) {
  const methodError = requireGet(event)
  if (methodError) {
    return methodError
  }

  const query = getQuery(event)
  const searchResult = parseSearchQuery(query.q)
  if (searchResult.error) {
    return jsonResponse(400, { error: searchResult.error })
  }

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
    search: searchResult.search,
  })
  if (upstream.error) {
    return upstream.error
  }

  const body = normalizeGameList(upstream.data, pageResult.page)
  return body
    ? jsonResponse(200, body)
    : jsonResponse(502, { error: 'RAWG devolvió una lista de juegos no válida.' })
}
