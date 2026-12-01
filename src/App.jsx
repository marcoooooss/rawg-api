import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getGameFilterOptions,
  getPopularGames,
  getSearchResults,
} from './api/games.js'
import GameCard from './components/GameCard.jsx'
import GameDetailModal from './components/GameDetailModal.jsx'
import './App.css'

const INITIAL_PAGE = 1

function App() {
  const [page, setPage] = useState(INITIAL_PAGE)
  const [requestNumber, setRequestNumber] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [filters, setFilters] = useState({ genres: [], platforms: [] })
  const [filterOptionsRequestNumber, setFilterOptionsRequestNumber] = useState(0)
  const [filterOptionsRequest, setFilterOptionsRequest] = useState({
    status: 'loading',
    options: null,
    errorMessage: '',
  })
  const [selectedGameId, setSelectedGameId] = useState(null)
  const openerRef = useRef(null)
  const [request, setRequest] = useState({
    key: null,
    status: 'loading',
    catalog: null,
    errorMessage: '',
  })
  const filterKey = JSON.stringify([filters.genres, filters.platforms])
  const requestKey = JSON.stringify([
    page,
    requestNumber,
    submittedSearch,
    filters.genres,
    filters.platforms,
  ])

  useEffect(() => {
    const controller = new AbortController()

    getGameFilterOptions({ signal: controller.signal })
      .then((options) => {
        if (!controller.signal.aborted) {
          setFilterOptionsRequest({
            status: 'success',
            options,
            errorMessage: '',
          })
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && error?.name !== 'AbortError') {
          setFilterOptionsRequest({
            status: 'error',
            options: null,
            errorMessage: error.message || 'No se pudieron cargar los filtros.',
          })
        }
      })

    return () => controller.abort()
  }, [filterOptionsRequestNumber])

  useEffect(() => {
    const controller = new AbortController()

    const options = {
      page,
      genres: filters.genres,
      platforms: filters.platforms,
      signal: controller.signal,
    }
    const gamesRequest = submittedSearch
      ? getSearchResults({ ...options, query: submittedSearch })
      : getPopularGames(options)

    gamesRequest
      .then((result) => {
        if (!controller.signal.aborted) {
          setRequest({
            key: requestKey,
            status: 'success',
            catalog: result,
            errorMessage: '',
          })
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && error?.name !== 'AbortError') {
          setRequest({
            key: requestKey,
            status: 'error',
            catalog: null,
            errorMessage: error.message || 'No se pudieron cargar los juegos.',
          })
        }
      })

    return () => controller.abort()
  }, [
    page,
    requestKey,
    requestNumber,
    submittedSearch,
    filters.genres,
    filters.platforms,
    filterKey,
  ])

  function retryCatalog() {
    setRequestNumber((current) => current + 1)
  }

  function retryFilterOptions() {
    setFilterOptionsRequestNumber((current) => current + 1)
  }

  function submitSearch(event) {
    event.preventDefault()
    setPage(INITIAL_PAGE)
    setSubmittedSearch(searchTerm.trim())
  }

  function resetSearch() {
    setSearchTerm('')
    setSubmittedSearch('')
    setPage(INITIAL_PAGE)
  }

  function updateFilter(filterName, value, checked) {
    setPage(INITIAL_PAGE)
    setFilters((current) => {
      const selectedValues = new Set(current[filterName])
      if (checked) {
        selectedValues.add(value)
      } else {
        selectedValues.delete(value)
      }

      return { ...current, [filterName]: [...selectedValues] }
    })
  }

  function clearFilters() {
    setPage(INITIAL_PAGE)
    setFilters({ genres: [], platforms: [] })
  }

  function showPreviousPage() {
    setPage((current) => Math.max(INITIAL_PAGE, current - 1))
  }

  function showNextPage() {
    if (catalog?.hasNextPage) {
      setPage((current) => current + 1)
    }
  }

  function openGameDetails(gameId, event) {
    openerRef.current = event.currentTarget
    setSelectedGameId(gameId)
  }

  const closeGameDetails = useCallback(() => {
    setSelectedGameId(null)
    openerRef.current?.focus()
  }, [])

  const currentRequest = request.key === requestKey
  const status = currentRequest ? request.status : 'loading'
  const catalog = currentRequest ? request.catalog : null
  const errorMessage = currentRequest ? request.errorMessage : ''
  const games = catalog?.results ?? []
  const filterOptions = filterOptionsRequest.options
  const hasActiveFilters = filters.genres.length > 0 || filters.platforms.length > 0
  const hasActiveQuery = submittedSearch.length > 0
  const hasActiveDiscovery = hasActiveQuery || hasActiveFilters
  const totalPages = catalog
    ? Math.max(1, Math.ceil(catalog.count / catalog.pageSize))
    : 1

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="RAWG, inicio">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>RAWG<span className="brand-divider">/</span>PLAY</span>
        </a>
        <span className="topbar-note">
          <span className="live-dot" aria-hidden="true" />
          DATOS DE RAWG
        </span>
      </header>

      <main className="page-content">
        <section className="hero" aria-labelledby="hero-title">
          <p className="eyebrow"><span className="eyebrow-line" />EXPLORA EL UNIVERSO GAMER</p>
          <h1 id="hero-title">Encuentra tu próxima <span>obsesión.</span></h1>
          <p className="hero-copy">
            Miles de mundos, historias y aventuras. Empieza por los favoritos de la comunidad.
          </p>
          <div className="hero-stats" aria-label="Información del catálogo">
            <span className="hero-stat-number">01</span>
            <span>CATÁLOGO EN DIRECTO</span>
            <span className="stat-separator" aria-hidden="true" />
            <span className="hero-stat-number">∞</span>
            <span>NUEVAS AVENTURAS</span>
          </div>
        </section>

        <section className="catalog-section" aria-labelledby="catalog-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">LO QUE ESTÁ JUGANDO LA COMUNIDAD</p>
              <h2 id="catalog-title">
                {hasActiveQuery ? 'Resultados de búsqueda' : hasActiveFilters ? 'Juegos filtrados' : 'Juegos populares'}
                <span className="heading-period">.</span>
              </h2>
            </div>
            {status === 'success' && (
              <p className="result-count">
                {catalog.count.toLocaleString('es-ES')} juegos en RAWG
              </p>
            )}
          </div>

          <div className="discovery-tools">
            <form className="search-form" role="search" onSubmit={submitSearch}>
              <label className="visually-hidden" htmlFor="game-search">Buscar videojuegos</label>
              <span className="search-icon" aria-hidden="true">⌕</span>
              <input
                id="game-search"
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Busca un videojuego…"
                maxLength={100}
              />
              {searchTerm && (
                <button
                  className="search-clear"
                  type="button"
                  onClick={resetSearch}
                  aria-label="Limpiar búsqueda"
                >
                  ×
                </button>
              )}
              <button className="button button-primary search-submit" type="submit">
                Buscar
              </button>
            </form>

            <div className="filter-toolbar">
              <span className="filter-caption">FILTRAR POR</span>
              {filterOptionsRequest.status === 'loading' && (
                <span className="filter-status" role="status">Cargando filtros…</span>
              )}
              {filterOptionsRequest.status === 'error' && (
                <span className="filter-status filter-error" role="alert">
                  {filterOptionsRequest.errorMessage}
                  <button type="button" onClick={retryFilterOptions}>Reintentar</button>
                </span>
              )}
              {filterOptionsRequest.status === 'success' && filterOptions && (
                <>
                  <details className="filter-menu">
                    <summary>
                      Géneros
                      {filters.genres.length > 0 && <span className="filter-count">{filters.genres.length}</span>}
                    </summary>
                    <div className="filter-options">
                      {filterOptions.genres.map((genre) => (
                        <label key={genre.id} className="filter-option">
                          <input
                            type="checkbox"
                            checked={filters.genres.includes(genre.slug)}
                            onChange={(event) => updateFilter('genres', genre.slug, event.target.checked)}
                          />
                          <span>{genre.name}</span>
                        </label>
                      ))}
                    </div>
                  </details>
                  <details className="filter-menu">
                    <summary>
                      Plataformas
                      {filters.platforms.length > 0 && <span className="filter-count">{filters.platforms.length}</span>}
                    </summary>
                    <div className="filter-options">
                      {filterOptions.platforms.map((platform) => (
                        <label key={platform.id} className="filter-option">
                          <input
                            type="checkbox"
                            checked={filters.platforms.includes(String(platform.id))}
                            onChange={(event) => updateFilter(
                              'platforms',
                              String(platform.id),
                              event.target.checked,
                            )}
                          />
                          <span>{platform.name}</span>
                        </label>
                      ))}
                    </div>
                  </details>
                  {hasActiveFilters && (
                    <button className="clear-filters" type="button" onClick={clearFilters}>
                      Limpiar filtros
                    </button>
                  )}
                  {hasActiveQuery && (
                    <button className="clear-filters" type="button" onClick={resetSearch}>
                      Limpiar búsqueda
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {status === 'loading' && (
            <div className="game-grid" role="status" aria-label="Cargando videojuegos">
              {Array.from({ length: 8 }, (_, index) => (
                <div className="game-skeleton" key={index}>
                  <div className="skeleton-image" />
                  <div className="skeleton-line skeleton-line-wide" />
                  <div className="skeleton-line skeleton-line-short" />
                </div>
              ))}
              <span className="visually-hidden">Cargando videojuegos…</span>
            </div>
          )}

          {status === 'error' && (
            <div className="message-panel error-panel" role="alert">
              <span className="message-icon" aria-hidden="true">!</span>
              <h3>No se pudo cargar el catálogo</h3>
              <p>{errorMessage}</p>
              <button className="button button-primary" type="button" onClick={retryCatalog}>
                Intentar de nuevo
              </button>
            </div>
          )}

          {status === 'success' && games.length === 0 && (
            <div className="message-panel" role="status">
              <span className="message-icon" aria-hidden="true">○</span>
              <h3>{hasActiveQuery ? 'No encontramos videojuegos' : 'No hay juegos para mostrar'}</h3>
              <p>
                {hasActiveQuery
                  ? `No hay resultados para «${submittedSearch}». Prueba otra búsqueda o cambia los filtros.`
                  : hasActiveFilters
                    ? 'No hay juegos que coincidan con estos filtros. Prueba otras opciones.'
                    : 'Vuelve a intentarlo dentro de un momento.'}
              </p>
              {hasActiveDiscovery && (
                <button className="button button-secondary" type="button" onClick={() => {
                  resetSearch()
                  clearFilters()
                }}>
                  Limpiar búsqueda y filtros
                </button>
              )}
            </div>
          )}

          {status === 'success' && games.length > 0 && (
            <div className="game-grid">
              {games.map((game, index) => (
                <GameCard
                  key={game.id}
                  game={game}
                  rank={index + 1 + (page - 1) * 20}
                  onSelect={openGameDetails}
                />
              ))}
            </div>
          )}

          {status === 'success' && games.length > 0 && (
            <nav className="pagination" aria-label="Paginación del catálogo">
              <button
                className="button button-secondary"
                type="button"
                onClick={showPreviousPage}
                disabled={page === INITIAL_PAGE}
              >
                <span aria-hidden="true">←</span> Anterior
              </button>
              <p aria-live="polite">
                Página <strong>{page}</strong> <span>de {totalPages}</span>
              </p>
              <button
                className="button button-secondary"
                type="button"
                onClick={showNextPage}
                disabled={!catalog.hasNextPage}
              >
                Siguiente <span aria-hidden="true">→</span>
              </button>
            </nav>
          )}
        </section>
      </main>

      {selectedGameId !== null && (
        <GameDetailModal gameId={selectedGameId} onClose={closeGameDetails} />
      )}

      <footer className="site-footer">
        <span>RAWG / PLAY</span>
        <span>DESCUBRE ALGO NUEVO</span>
      </footer>
    </div>
  )
}

export default App
