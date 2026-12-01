import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GameDetailModal from './GameDetailModal.jsx'
import { getGameDetails } from '../api/games.js'

vi.mock('../api/games.js', () => ({
  getGameDetails: vi.fn(),
}))

describe('game detail modal', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renders remote text as text and rejects unsupported media and website URLs', async () => {
    getGameDetails.mockResolvedValue({
      id: 8,
      name: '<img src=x onerror=alert(1)>',
      backgroundImage: 'data:image/svg+xml,<svg/>',
      description: '<script>alert(1)</script> Descripción segura',
      released: '2021-02-25',
      rating: 4.6,
      metacritic: 87,
      genres: [{ id: 1, name: 'Adventure' }],
      platforms: [{ id: 4, name: 'PC' }],
      website: 'javascript:alert(1)',
    })

    const onClose = vi.fn()
    render(<GameDetailModal gameId={8} onClose={onClose} />)

    expect(await screen.findByRole('heading', {
      name: '<img src=x onerror=alert(1)>',
    })).toBeInTheDocument()
    expect(screen.getByText('<script>alert(1)</script> Descripción segura'))
      .toBeInTheDocument()
    expect(screen.getByText('2021-02-25')).toBeInTheDocument()
    expect(screen.getByText('4.6 / 5')).toBeInTheDocument()
    expect(screen.getByText('Adventure')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /sitio oficial/i })).not.toBeInTheDocument()
    expect(screen.getByText('RAWG')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('shows a detail request error and allows retrying', async () => {
    getGameDetails
      .mockRejectedValueOnce(new Error('No disponible'))
      .mockResolvedValueOnce({
        id: 8,
        name: 'Hades',
        backgroundImage: null,
        description: '',
        released: null,
        rating: null,
        metacritic: null,
        genres: [],
        platforms: [],
        website: null,
      })

    render(<GameDetailModal gameId={8} onClose={() => {}} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('No disponible')
    fireEvent.click(screen.getByRole('button', { name: 'Intentar de nuevo' }))
    expect(await screen.findByRole('heading', { name: 'Hades' })).toBeInTheDocument()
  })
})
