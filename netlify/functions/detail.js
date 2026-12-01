import {
  getQuery,
  jsonResponse,
  normalizeGameDetails,
  parseGameId,
  requestRawg,
  requireGet,
} from '../lib/rawg.js'

export async function handler(event) {
  const methodError = requireGet(event)
  if (methodError) {
    return methodError
  }

  const idResult = parseGameId(getQuery(event).id)
  if (idResult.error) {
    return jsonResponse(400, { error: idResult.error })
  }

  const upstream = await requestRawg(`games/${idResult.id}`)
  if (upstream.error) {
    return upstream.error
  }

  const body = normalizeGameDetails(upstream.data)
  return body
    ? jsonResponse(200, body, { 'Cache-Control': 'public, max-age=60' })
    : jsonResponse(502, { error: 'RAWG devolvió detalles de juego no válidos.' })
}
