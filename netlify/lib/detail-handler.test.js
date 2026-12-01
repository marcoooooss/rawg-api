import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  requestRawg: vi.fn(),
}))

vi.mock('./rawg.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    requestRawg: mocks.requestRawg,
  }
})

import { handler } from '../functions/detail.js'

describe('detail function', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('reads the game id from the rewritten function path', async () => {
    mocks.requestRawg.mockResolvedValue({
      data: { id: 3328, name: 'The Witcher 3: Wild Hunt' },
    })

    const response = await handler({
      httpMethod: 'GET',
      path: '/.netlify/functions/detail/3328',
      queryStringParameters: {},
    })

    expect(mocks.requestRawg).toHaveBeenCalledWith('games/3328')
    expect(response.statusCode).toBe(200)
  })
})
