import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, BookOpen, Pencil, Trash2 } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { createBook, deleteBook, getBook, replaceBook } from '../api/books.ts'
import { getErrorMessage } from '../api/client.ts'
import { useAuth } from '../auth/useAuth.ts'
import { BookCover } from '../components/BookCover.tsx'
import { ErrorState, LoadingState } from '../components/Feedback.tsx'
import type { Book, BookWriteRequest } from '../types.ts'
import { AppLink } from '../components/AppLink.tsx'

export function BookDetailPage() {
  const { id } = useParams()
  const invalidBookId = !id || !/^\d+$/.test(id)
  const { token, user } = useAuth()
  const [book, setBook] = useState<Book | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    if (!invalidBookId && id) {
      getBook(Number(id), controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) setBook(result)
        })
        .catch((requestError: unknown) => {
          if (!controller.signal.aborted) setError(getErrorMessage(requestError))
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    }
    return () => controller.abort()
  }, [id, invalidBookId])

  const loadBook = useCallback(async () => {
    if (!id || !/^\d+$/.test(id)) return
    setLoading(true)
    setError(null)
    try {
      setBook(await getBook(Number(id)))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [id])

  async function handleDelete() {
    if (!book || !token || !window.confirm(`Remove “${book.title}” from the shared bookshelf?`)) return
    setDeleting(true)
    try {
      await deleteBook(book.id, token)
      navigate('/')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
      setDeleting(false)
    }
  }

  if (invalidBookId) return <ErrorState message="That book could not be found." />
  if (loading) return <LoadingState label="Finding this book…" />
  if (error) return <ErrorState message={error} onRetry={() => void loadBook()} />
  if (!book) return <ErrorState message="That book could not be found." />

  return (
    <section className="detail-page">
      <AppLink to="/" className="back-link"><ArrowLeft size={16} /> Back to the shelf</AppLink>
      <div className="detail-card">
        <div className="detail-card__cover"><BookCover title={book.title} author={book.author} index={book.id} large /></div>
        <div className="detail-card__content">
          <span className="eyebrow">A BOOK ON THE BLUEBIRD SHELF</span>
          {book.genre && <span className="genre-pill">{book.genre}</span>}
          <h1>{book.title}</h1>
          <p className="detail-author">by {book.author}</p>
          <div className="detail-rule" />
          {book.description ? <p className="detail-description">{book.description}</p> : <p className="detail-description detail-description--muted">A story waiting to be discovered.</p>}
          <dl className="book-facts">
            {book.publicationYear && <div><dt>Published</dt><dd>{book.publicationYear}</dd></div>}
            {book.publisher && <div><dt>Publisher</dt><dd>{book.publisher}</dd></div>}
            {book.isbn && <div><dt>ISBN</dt><dd>{book.isbn}</dd></div>}
          </dl>
          {user?.role === 'Admin' ? (
            <div className="detail-actions">
              <AppLink className="button button--primary" to={`/books/${book.id}/edit`}><Pencil size={16} /> Edit book</AppLink>
              <button type="button" className="button button--danger-quiet" onClick={() => void handleDelete()} disabled={deleting}>
                <Trash2 size={16} /> {deleting ? 'Removing…' : 'Remove'}
              </button>
            </div>
          ) : (
            <p className="detail-signin"><BookOpen size={16} /> {user ? 'Only administrators can manage the shared shelf.' : <> <AppLink to="/login">Sign in</AppLink> to manage books if you are an administrator.</>}</p>
          )}
        </div>
      </div>
    </section>
  )
}

const blankBook: BookWriteRequest = {
  title: '',
  author: '',
  isbn: '',
  description: '',
  publisher: '',
  publicationYear: null,
  genre: '',
}

export function BookEditorPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams()
  const { token, user } = useAuth()
  const invalidEditId = mode === 'edit' && (!id || !/^\d+$/.test(id))
  const [form, setForm] = useState<BookWriteRequest>(blankBook)
  const [loading, setLoading] = useState(mode === 'edit')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (mode !== 'edit' || invalidEditId || !id) return
    const controller = new AbortController()
    void getBook(Number(id), controller.signal)
      .then((book) => setForm({
        title: book.title,
        author: book.author,
        isbn: book.isbn ?? '',
        description: book.description ?? '',
        publisher: book.publisher ?? '',
        publicationYear: book.publicationYear,
        genre: book.genre ?? '',
      }))
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [id, mode, invalidEditId])

  if (!user || !token) return <Navigate to="/login" replace state={{ from: mode === 'edit' ? `/books/${id}/edit` : '/books/new' }} />
  if (user.role !== 'Admin') return <Navigate to="/" replace />
  if (invalidEditId) return <ErrorState message="That book could not be found." />

  function update(field: keyof BookWriteRequest, value: string) {
    setForm((current) => ({
      ...current,
      [field]: field === 'publicationYear' ? (value ? Number(value) : null) : value,
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return
    setSubmitting(true)
    setError(null)
    const payload: BookWriteRequest = {
      ...form,
      title: form.title.trim(),
      author: form.author.trim(),
      isbn: form.isbn?.trim() || null,
      description: form.description?.trim() || null,
      publisher: form.publisher?.trim() || null,
      genre: form.genre?.trim() || null,
    }
    try {
      const book = mode === 'create'
        ? await createBook(payload, token)
        : await replaceBook(Number(id), payload, token)
      navigate(`/books/${book.id}`)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Opening the book details…" />

  return (
    <section className="editor-page">
      <AppLink to={mode === 'edit' && id ? `/books/${id}` : '/'} className="back-link"><ArrowLeft size={16} /> {mode === 'edit' ? 'Back to book' : 'Back to the shelf'}</AppLink>
      <div className="editor-card">
        <div className="editor-heading">
          <span className="eyebrow">{mode === 'create' ? 'GROW THE COLLECTION' : 'UPDATE THE SHELF'}</span>
          <h1>{mode === 'create' ? 'Add a book' : 'Edit book details'}</h1>
          <p>Share a few details so other readers can find it.</p>
        </div>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <form className="editor-form" onSubmit={handleSubmit}>
          <div className="form-field"><label className="form-label" htmlFor="book-title">Title <span className="required-mark">*</span></label><input id="book-title" value={form.title} onChange={(event) => update('title', event.target.value)} maxLength={255} required /></div>
          <div className="form-field"><label className="form-label" htmlFor="book-author">Author <span className="required-mark">*</span></label><input id="book-author" value={form.author} onChange={(event) => update('author', event.target.value)} maxLength={255} required /></div>
          <div className="form-row">
            <div className="form-field"><label className="form-label" htmlFor="book-genre">Genre</label><input id="book-genre" value={form.genre ?? ''} onChange={(event) => update('genre', event.target.value)} maxLength={100} placeholder="e.g. Fiction" /></div>
            <div className="form-field"><label className="form-label" htmlFor="book-year">Publication year</label><input id="book-year" type="number" min={0} max={9999} value={form.publicationYear ?? ''} onChange={(event) => update('publicationYear', event.target.value)} /></div>
          </div>
          <div className="form-row">
            <div className="form-field"><label className="form-label" htmlFor="book-isbn">ISBN</label><input id="book-isbn" value={form.isbn ?? ''} onChange={(event) => update('isbn', event.target.value)} maxLength={17} /></div>
            <div className="form-field"><label className="form-label" htmlFor="book-publisher">Publisher</label><input id="book-publisher" value={form.publisher ?? ''} onChange={(event) => update('publisher', event.target.value)} maxLength={255} /></div>
          </div>
          <div className="form-field"><label className="form-label" htmlFor="book-description">Description</label><textarea id="book-description" rows={4} value={form.description ?? ''} onChange={(event) => update('description', event.target.value)} maxLength={5000} placeholder="What makes this book worth sharing?" /></div>
          <div className="editor-actions">
            <AppLink className="button button--outline" to={mode === 'edit' && id ? `/books/${id}` : '/'}>Cancel</AppLink>
            <button type="submit" className="button button--primary" disabled={submitting}>
              <BookOpen size={17} /> {submitting ? 'Saving…' : mode === 'create' ? 'Add to the shelf' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
