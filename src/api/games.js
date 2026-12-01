async function requestJson(path, signal) {
  const response = await fetch(path, { signal })
  let data

  try {
    data = await response.json()
  } catch {
    throw new Error('El servidor devolvió una respuesta no válida.')
  }

  if (!response.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : 'No se pudo completar la solicitud.',
    )
  }

  return data
}

export function getPopularGames({
  page = 1,
  genres = [],
  platforms = [],
  signal,
} = {}) {
  const params = new URLSearchParams({ page: String(page) })
  if (genres.length > 0) {
    params.set('genres', genres.join(','))
  }
  if (platforms.length > 0) {
    params.set('platforms', platforms.join(','))
  }
  return requestJson(`/api/games/popular?${params}`, signal)
}

export function getSearchResults({
  query,
  page = 1,
  genres = [],
  platforms = [],
  signal,
} = {}) {
  const params = new URLSearchParams({
    q: query,
    page: String(page),
  })

  if (genres.length > 0) {
    params.set('genres', genres.join(','))
  }
  if (platforms.length > 0) {
    params.set('platforms', platforms.join(','))
  }

  return requestJson(`/api/games/search?${params}`, signal)
}

export function getGameFilterOptions({ signal } = {}) {
  return requestJson('/api/games/filters', signal)
}

export function getGameDetails(id, { signal } = {}) {
  return requestJson(`/api/games/${encodeURIComponent(id)}`, signal)
}
