import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, BookOpen, Search, Sparkles } from 'lucide-react'
import { AppLink } from '../components/AppLink.tsx'
import { getBooks } from '../api/books.ts'
import { getErrorMessage } from '../api/client.ts'
import { useAuth } from '../auth/useAuth.ts'
import { BookCard } from '../components/BookCard.tsx'
import { ErrorState, LoadingState } from '../components/Feedback.tsx'
import type { Book } from '../types.ts'

const pageSize = 12
const batchSize = 100

export function CatalogPage() {
  const { user } = useAuth()
  const [books, setBooks] = useState<Book[]>([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getBooks(0, batchSize, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setBooks(result)
        setHasMore(result.length === batchSize)
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const loadBooks = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getBooks(0, batchSize)
      setBooks(result)
      setHasMore(result.length === batchSize)
      setPage(0)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  const filteredBooks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return books
    return books.filter((book) =>
      [book.title, book.author, book.genre, book.publisher, book.isbn]
        .some((value) => value?.toLowerCase().includes(normalizedQuery)),
    )
  }, [books, query])

  const pageCount = Math.max(1, Math.ceil(filteredBooks.length / pageSize))
  const visibleBooks = filteredBooks.slice(page * pageSize, (page + 1) * pageSize)

  async function loadMore() {
    setLoadingMore(true)
    setError(null)
    try {
      const result = await getBooks(books.length, batchSize)
      setBooks((current) => [...current, ...result])
      setHasMore(result.length === batchSize)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoadingMore(false)
    }
  }

  function updateQuery(value: string) {
    setQuery(value)
    setPage(0)
  }

  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <span className="eyebrow"><Sparkles size={14} /> YOUR NEXT CHAPTER STARTS HERE</span>
          <h1>Find a story<br /><span>that feels like you.</span></h1>
          <p>Wander through a little collection of big ideas, new worlds, and old favorites.</p>
          <a className="hero__link" href="#catalog">Explore the collection <ArrowRight size={17} /></a>
        </div>
        <div className="hero__art" aria-hidden="true">
          <div className="hero-sun" />
          <div className="hero-book hero-book--back"><span>THE QUIET<br />BETWEEN</span></div>
          <div className="hero-book hero-book--front"><BookOpen size={24} /><span>WAYS OF<br />SEEING</span><small>A collection of stories</small></div>
          <div className="hero-note">A good book<br />changes everything.</div>
          <span className="hero-spark hero-spark--one">✳</span>
          <span className="hero-spark hero-spark--two">✳</span>
        </div>
      </section>

      <section className="catalog-section" id="catalog">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE BLUEBIRD SHELF</span>
            <h2>Books to get lost in</h2>
            <p>A shared shelf, always room for one more.</p>
          </div>
          {user?.role === 'Admin' && (
            <AppLink to="/books/new" className="button button--primary button--desktop">
              <BookOpen size={17} /> Add a book
            </AppLink>
          )}
        </div>

        <div className="catalog-toolbar">
          <label className="search-field">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Search books</span>
            <input
              type="search"
              placeholder="Search title, author, or genre…"
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
            />
            {query && <button type="button" className="search-clear" onClick={() => updateQuery('')}>Clear</button>}
          </label>
          <span className="result-count">
          <BookOpen size={15} /> {loading ? 'Gathering books…' : `${filteredBooks.length}${hasMore ? '+' : ''} ${filteredBooks.length === 1 ? 'book' : 'books'}`}
          </span>
        </div>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={() => void loadBooks()} />}
        {!loading && !error && visibleBooks.length === 0 && (
          <div className="empty-state">
            <span className="empty-state__icon"><BookOpen size={26} /></span>
            <h3>{query ? 'No books found' : 'The shelf is waiting'}</h3>
            <p>{query ? 'Try another title, author, or genre.' : 'Be the first to add a favorite to the collection.'}</p>
            {query && hasMore && (
              <button type="button" className="button button--outline" onClick={() => void loadMore()} disabled={loadingMore}>
                {loadingMore ? 'Searching more books…' : 'Search more books'}
              </button>
            )}
            {!query && user?.role === 'Admin' && <AppLink className="button button--primary" to="/books/new">Add the first book</AppLink>}
            {!query && !user && <AppLink className="text-link" to="/register">Create an account to add a book <ArrowRight size={15} /></AppLink>}
          </div>
        )}

        {!loading && visibleBooks.length > 0 && (
          <>
            <div className="book-grid">
              {visibleBooks.map((book, index) => (
                <BookCard key={book.id} book={book} index={page * pageSize + index} />
              ))}
            </div>
            <div className="catalog-pagination">
              <button
                type="button"
                className="button button--outline"
                disabled={page === 0}
                onClick={() => setPage((current) => Math.max(0, current - 1))}
              >
                Previous
              </button>
              <span>Page {page + 1} of {pageCount}</span>
              {page + 1 < pageCount ? (
                <button type="button" className="button button--outline" onClick={() => setPage((current) => current + 1)}>
                  Next
                </button>
              ) : hasMore ? (
                <button type="button" className="button button--outline" onClick={() => void loadMore()} disabled={loadingMore}>
                  {loadingMore ? 'Loading…' : <>Load more <ArrowDown size={16} /></>}
                </button>
              ) : (
                <span className="catalog-pagination__end">You’re all caught up</span>
              )}
            </div>
          </>
        )}
      </section>

      <section className="join-banner">
        <div className="join-banner__icon"><BookOpen size={22} /></div>
        <div>
          <h2>Every reader has a story.</h2>
          <p>Make your own little corner of the shelf.</p>
        </div>
        {!user && <AppLink to="/register" className="button button--light">Join the bookshelf <ArrowRight size={16} /></AppLink>}
        {user && <AppLink to="/profile" className="button button--light">Your profile <ArrowRight size={16} /></AppLink>}
      </section>
    </>
  )
}
