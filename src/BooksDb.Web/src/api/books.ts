import { apiRequest } from './client.ts'
import type { Book, BookWriteRequest } from '../types.ts'

export function getBooks(offset = 0, limit = 100, signal?: AbortSignal) {
  const query = new URLSearchParams({ offset: String(offset), limit: String(limit) })
  return apiRequest<Book[]>(`/api/books?${query}`, { signal })
}

export function getBook(id: number, signal?: AbortSignal) {
  return apiRequest<Book>(`/api/books/${id}`, { signal })
}

export function createBook(book: BookWriteRequest, token: string) {
  return apiRequest<Book>('/api/books', {
    method: 'POST',
    body: JSON.stringify(book),
    token,
  })
}

export function replaceBook(id: number, book: BookWriteRequest, token: string) {
  return apiRequest<Book>(`/api/books/${id}`, {
    method: 'PUT',
    body: JSON.stringify(book),
    token,
  })
}

export function deleteBook(id: number, token: string) {
  return apiRequest<void>(`/api/books/${id}`, { method: 'DELETE', token })
}
