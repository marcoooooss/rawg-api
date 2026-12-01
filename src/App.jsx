import { useCallback, useEffect, useRef, useState } from 'react'
import { getPopularGames } from './api/games.js'
import GameCard from './components/GameCard.jsx'
import GameDetailModal from './components/GameDetailModal.jsx'
import './App.css'

const INITIAL_PAGE = 1

function App() {
  const [page, setPage] = useState(INITIAL_PAGE)
  const [requestNumber, setRequestNumber] = useState(0)
  const [selectedGameId, setSelectedGameId] = useState(null)
  const openerRef = useRef(null)
  const [request, setRequest] = useState({
    key: null,
    status: 'loading',
    catalog: null,
    errorMessage: '',
  })
  const requestKey = `${page}:${requestNumber}`

  useEffect(() => {
    const controller = new AbortController()

    getPopularGames({ page, signal: controller.signal })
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
  }, [page, requestKey, requestNumber])

  function retryCatalog() {
    setRequestNumber((current) => current + 1)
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
              <h2 id="catalog-title">Juegos populares<span className="heading-period">.</span></h2>
            </div>
            {status === 'success' && (
              <p className="result-count">
                {catalog.count.toLocaleString('es-ES')} juegos en RAWG
              </p>
            )}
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
              <h3>No hay juegos para mostrar</h3>
              <p>Vuelve a intentarlo dentro de un momento.</p>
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
