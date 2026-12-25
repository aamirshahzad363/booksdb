import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest, ApiError } from './client.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiRequest', () => {
  it('sends JSON requests with the bearer token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 8 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiRequest<{ id: number }>('/api/books', {
      method: 'POST',
      body: JSON.stringify({ title: 'A book' }),
      token: 'test-token',
    })).resolves.toEqual({ id: 8 })

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    const headers = new Headers(options.headers)
    expect(headers.get('Authorization')).toBe('Bearer test-token')
    expect(headers.get('Content-Type')).toBe('application/json')
  })

  it('preserves ProblemDetails and validation errors from the API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        title: 'Conflict',
        detail: 'That email is already in use.',
        errors: { email: ['That email is already in use.'] },
      }), {
        status: 409,
        headers: { 'Content-Type': 'application/problem+json' },
      }),
    ))

    await expect(apiRequest('/api/auth/register', { method: 'POST', body: '{}' }))
      .rejects.toMatchObject({
        name: 'ApiError',
        status: 409,
        message: 'That email is already in use.',
        fields: { email: ['That email is already in use.'] },
      } satisfies Partial<ApiError>)
  })

  it('turns network failures into a user-facing API error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network down')))

    await expect(apiRequest('/api/books'))
      .rejects.toMatchObject({
        name: 'ApiError',
        status: 0,
        message: 'Could not reach the book service. Check that the API is running.',
      })
  })
})
