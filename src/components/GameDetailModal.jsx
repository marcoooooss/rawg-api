import { useEffect, useRef, useState } from 'react'
import { getGameDetails } from '../api/games.js'
import { getSafeHttpUrl } from '../utils/url.js'

function GameDetailModal({ gameId, onClose }) {
  const [requestNumber, setRequestNumber] = useState(0)
  const [request, setRequest] = useState({
    key: null,
    status: 'loading',
    game: null,
    errorMessage: '',
  })
  const closeButtonRef = useRef(null)
  const requestKey = `${gameId}:${requestNumber}`

  useEffect(() => {
    const controller = new AbortController()
    getGameDetails(gameId, { signal: controller.signal })
      .then((game) => {
        if (!controller.signal.aborted) {
          setRequest({ key: requestKey, status: 'success', game, errorMessage: '' })
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && error?.name !== 'AbortError') {
          setRequest({
            key: requestKey,
            status: 'error',
            game: null,
            errorMessage: error.message || 'No se pudieron cargar los detalles.',
          })
        }
      })

    return () => controller.abort()
  }, [gameId, requestKey, requestNumber])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const currentRequest = request.key === requestKey
  const status = currentRequest ? request.status : 'loading'
  const game = currentRequest ? request.game : null
  const errorMessage = currentRequest ? request.errorMessage : ''
  const imageUrl = getSafeHttpUrl(game?.backgroundImage)
  const websiteUrl = getSafeHttpUrl(game?.website)

  return (
    <div
      className="detail-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <section
        className="detail-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Ficha del juego"
        aria-labelledby={game ? 'detail-title' : undefined}
        aria-busy={status === 'loading'}
      >
        <div className="detail-dialog-topbar">
          <span className="eyebrow"><span className="eyebrow-line" />FICHA DEL JUEGO</span>
          <button
            ref={closeButtonRef}
            className="close-button"
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        {status === 'loading' && (
          <div className="detail-message" role="status">
            <span className="loading-spinner" aria-hidden="true" />
            <p>Cargando ficha…</p>
          </div>
        )}

        {status === 'error' && (
          <div className="detail-message" role="alert">
            <p>{errorMessage}</p>
            <button
              className="button button-primary"
              type="button"
              onClick={() => setRequestNumber((current) => current + 1)}
            >
              Intentar de nuevo
            </button>
          </div>
        )}

        {status === 'success' && game && (
          <>
            <div className="detail-cover">
              {imageUrl
                ? <img src={imageUrl} alt="" />
                : <div className="image-placeholder" aria-hidden="true">RAWG</div>}
            </div>
            <div className="detail-content">
              <h2 id="detail-title">{game.name}</h2>
              <div className="detail-highlights">
                <div>
                  <span className="detail-label">LANZAMIENTO</span>
                  <span>{game.released || 'Sin fecha disponible'}</span>
                </div>
                <div>
                  <span className="detail-label">VALORACIÓN RAWG</span>
                  <span>{game.rating === null ? 'Sin valoración' : `${game.rating} / 5`}</span>
                </div>
                <div>
                  <span className="detail-label">METACRITIC</span>
                  <span>{game.metacritic === null ? 'Sin puntuación' : game.metacritic}</span>
                </div>
              </div>

              <div className="detail-section">
                <h3>Acerca del juego</h3>
                <p className="detail-description">
                  {game.description || 'No hay descripción disponible.'}
                </p>
              </div>

              <div className="detail-columns">
                <div className="detail-section">
                  <h3>Géneros</h3>
                  <div className="detail-tags">
                    {game.genres.length > 0
                      ? game.genres.map((genre) => <span key={genre.id}>{genre.name}</span>)
                      : <span>Sin géneros disponibles</span>}
                  </div>
                </div>
                <div className="detail-section">
                  <h3>Plataformas</h3>
                  <div className="detail-tags">
                    {game.platforms.length > 0
                      ? game.platforms.map((platform) => <span key={platform.id}>{platform.name}</span>)
                      : <span>Sin plataformas disponibles</span>}
                  </div>
                </div>
              </div>

              {websiteUrl && (
                <a
                  className="official-link"
                  href={websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Visitar sitio oficial <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default GameDetailModal
