import { getSafeHttpUrl } from '../utils/url.js'

function GameCard({ game, rank, onSelect }) {
  const imageUrl = getSafeHttpUrl(game.backgroundImage)

  return (
    <article className="game-card">
      <button
        className="game-card-open"
        type="button"
        onClick={(event) => onSelect(game.id, event)}
        aria-label={`Ver detalles de ${game.name}`}
      >
        <span className="visually-hidden">Abrir ficha de {game.name}</span>
      </button>
      <div className="game-card-image">
        {imageUrl
          ? <img src={imageUrl} alt="" loading="lazy" />
          : <div className="image-placeholder" aria-hidden="true">RAWG</div>}
        <span className="game-card-index">{String(rank).padStart(2, '0')}</span>
      </div>
      <div className="game-card-content">
        <div className="game-card-title-row">
          <h3>{game.name}</h3>
          {game.metacritic !== null && (
            <span className="metacritic-score" aria-label={`Metacritic ${game.metacritic}`}>
              {game.metacritic}
            </span>
          )}
        </div>
        <div className="platform-list" aria-label="Plataformas">
          {game.platforms.slice(0, 3).map((platform) => (
            <span key={platform.id}>{platform.name}</span>
          ))}
          {game.platforms.length > 3 && (
            <span>+{game.platforms.length - 3}</span>
          )}
        </div>
      </div>
    </article>
  )
}

export default GameCard
