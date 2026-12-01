import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'
import {
  getGameDetails,
  getGameFilterOptions,
  getPopularGames,
  getSearchResults,
} from './api/games.js'

vi.mock('./api/games.js', () => ({
  getGameDetails: vi.fn(),
  getGameFilterOptions: vi.fn(),
  getPopularGames: vi.fn(),
  getSearchResults: vi.fn(),
}))

const game = {
  id: 1,
  name: 'Hollow Knight',
  backgroundImage: 'https://media.rawg.io/hollow-knight.jpg',
  metacritic: 87,
  platforms: [{ id: 4, name: 'PC' }],
}

describe('popular games catalog', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    getGameFilterOptions.mockResolvedValue({
      genres: [{ id: 1, name: 'Action', slug: 'action' }],
      platforms: [{ id: 4, name: 'PC' }],
    })
  })

  it('shows loading, then displays games and advances through pages', async () => {
    let resolveFirstPage
    getPopularGames
      .mockReturnValueOnce(new Promise((resolve) => {
        resolveFirstPage = resolve
      }))
      .mockResolvedValueOnce({
        count: 40,
        pageSize: 20,
        hasNextPage: false,
        results: [{ ...game, id: 2, name: 'Celeste' }],
      })

    render(<App />)
    expect(screen.getByRole('status', { name: 'Cargando videojuegos' })).toBeInTheDocument()

    resolveFirstPage({
      count: 40,
      pageSize: 20,
      hasNextPage: true,
      results: [game],
    })

    expect(await screen.findByRole('heading', { name: 'Hollow Knight' })).toBeInTheDocument()
    expect(screen.getByLabelText('Metacritic 87')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /siguiente/i })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: /siguiente/i }))
    expect(await screen.findByRole('heading', { name: 'Celeste' })).toBeInTheDocument()
    expect(getPopularGames).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2, signal: expect.any(AbortSignal) }),
    )
  })

  it('shows a clear empty state', async () => {
    getPopularGames.mockResolvedValue({
      count: 0,
      pageSize: 20,
      hasNextPage: false,
      results: [],
    })

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'No hay juegos para mostrar' }))
      .toBeInTheDocument()
  })

  it('shows request errors and allows retrying', async () => {
    getPopularGames
      .mockRejectedValueOnce(new Error('Servicio no disponible'))
      .mockResolvedValueOnce({
        count: 1,
        pageSize: 20,
        hasNextPage: false,
        results: [game],
      })

    render(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Servicio no disponible')
    fireEvent.click(screen.getByRole('button', { name: 'Intentar de nuevo' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Hollow Knight' })).toBeInTheDocument()
    })
  })

  it('opens the selected game details and restores focus after closing', async () => {
    getPopularGames.mockResolvedValue({
      count: 1,
      pageSize: 20,
      hasNextPage: false,
      results: [game],
    })
    getGameDetails.mockResolvedValue({
      ...game,
      description: 'Una aventura en un reino olvidado.',
      released: '2017-02-24',
      rating: 4.4,
      genres: [{ id: 1, name: 'Adventure' }],
      website: 'https://hollowknight.com/',
    })

    render(<App />)
    const openButton = await screen.findByRole('button', { name: 'Ver detalles de Hollow Knight' })
    fireEvent.click(openButton)

    const dialog = await screen.findByRole('dialog', { name: 'Ficha del juego' })
    expect(await screen.findByText('Una aventura en un reino olvidado.'))
      .toBeInTheDocument()
    expect(screen.getByText('2017-02-24')).toBeInTheDocument()
    expect(screen.getByText('4.4 / 5')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /visitar sitio oficial/i }))
      .toHaveAttribute('href', 'https://hollowknight.com/')
    expect(getGameDetails).toHaveBeenCalledWith(1, { signal: expect.any(AbortSignal) })

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar ficha' }))
    expect(dialog).not.toBeInTheDocument()
    expect(openButton).toHaveFocus()
  })

  it('searches by title and combines genre and platform filters', async () => {
    const hades = { ...game, id: 2, name: 'Hades' }
    getPopularGames.mockResolvedValue({
      count: 1,
      pageSize: 20,
      hasNextPage: false,
      results: [game],
    })
    getSearchResults.mockResolvedValue({
      count: 1,
      pageSize: 20,
      hasNextPage: false,
      results: [hades],
    })

    render(<App />)
    await screen.findByRole('heading', { name: 'Hollow Knight' })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar videojuegos' }), {
      target: { value: 'Hades' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))

    expect(await screen.findByRole('heading', { name: 'Hades' })).toBeInTheDocument()
    expect(getSearchResults).toHaveBeenLastCalledWith(
      expect.objectContaining({
        query: 'Hades',
        page: 1,
        genres: [],
        platforms: [],
      }),
    )

    fireEvent.click(screen.getByText('Géneros'))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Action' }))
    await waitFor(() => {
      expect(getSearchResults).toHaveBeenLastCalledWith(
        expect.objectContaining({
          query: 'Hades',
          genres: ['action'],
          platforms: [],
        }),
      )
    })

    fireEvent.click(screen.getByText('Plataformas'))
    fireEvent.click(screen.getByRole('checkbox', { name: 'PC' }))
    await waitFor(() => {
      expect(getSearchResults).toHaveBeenLastCalledWith(
        expect.objectContaining({
          query: 'Hades',
          genres: ['action'],
          platforms: ['4'],
        }),
      )
    })
  })
})
