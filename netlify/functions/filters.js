import {
  jsonResponse,
  normalizeOptions,
  requestRawg,
  requireGet,
} from '../lib/rawg.js'

export async function handler(event) {
  const methodError = requireGet(event)
  if (methodError) {
    return methodError
  }

  const [genres, platforms] = await Promise.all([
    requestRawg('genres', { page_size: 50, page: 1 }),
    requestRawg('platforms', { page_size: 50, page: 1 }),
  ])
  if (genres.error) {
    return genres.error
  }
  if (platforms.error) {
    return platforms.error
  }

  const normalizedGenres = normalizeOptions(genres.data)
  const normalizedPlatforms = normalizeOptions(platforms.data)
  if (!normalizedGenres || !normalizedPlatforms) {
    return jsonResponse(502, { error: 'RAWG devolvió opciones de filtros no válidas.' })
  }

  return jsonResponse(
    200,
    { genres: normalizedGenres, platforms: normalizedPlatforms },
    { 'Cache-Control': 'public, max-age=3600' },
  )
}
