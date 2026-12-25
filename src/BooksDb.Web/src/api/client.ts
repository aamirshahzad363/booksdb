const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5098').replace(/\/$/, '')

export class ApiError extends Error {
  readonly status: number
  readonly fields: Record<string, string[]>

  constructor(message: string, status: number, fields: Record<string, string[]> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

interface ApiOptions extends RequestInit {
  token?: string | null
}

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { token, headers: requestHeaders, ...requestOptions } = options
  const headers = new Headers(requestHeaders)

  if (requestOptions.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...requestOptions, headers })
  } catch {
    throw new ApiError('Could not reach the book service. Check that the API is running.', 0)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') ?? ''
  const payload: unknown = contentType.includes('json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    throw problemToApiError(payload, response.status)
  }

  return payload as T
}

function problemToApiError(payload: unknown, status: number): ApiError {
  if (typeof payload !== 'object' || payload === null) {
    return new ApiError('The request could not be completed.', status)
  }

  const problem = payload as {
    title?: unknown
    detail?: unknown
    errors?: unknown
  }
  const fields: Record<string, string[]> = {}

  if (typeof problem.errors === 'object' && problem.errors !== null) {
    for (const [field, messages] of Object.entries(problem.errors)) {
      if (Array.isArray(messages)) {
        fields[field] = messages.filter((message): message is string => typeof message === 'string')
      }
    }
  }

  const message =
    (typeof problem.detail === 'string' && problem.detail) ||
    (typeof problem.title === 'string' && problem.title) ||
    'The request could not be completed.'

  return new ApiError(message, status, fields)
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message
  }
  return 'Something went wrong. Please try again.'
}
