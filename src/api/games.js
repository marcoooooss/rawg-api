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

export function getPopularGames({ page = 1, signal } = {}) {
  const params = new URLSearchParams({ page: String(page) })
  return requestJson(`/api/games/popular?${params}`, signal)
}

export function getGameDetails(id, { signal } = {}) {
  return requestJson(`/api/games/${encodeURIComponent(id)}`, signal)
}
