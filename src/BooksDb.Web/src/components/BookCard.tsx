import { ArrowUpRight, BookMarked } from 'lucide-react'
import type { Book } from '../types.ts'
import { AppLink } from './AppLink.tsx'
import { BookCover } from './BookCover.tsx'

export function BookCard({ book, index }: { book: Book; index: number }) {
  return (
    <article className="book-card">
      <AppLink to={`/books/${book.id}`} className="book-card__cover-link" aria-label={`View ${book.title}`}>
        <BookCover title={book.title} author={book.author} index={index} />
      </AppLink>
      <div className="book-card__body">
        <div className="book-card__meta">
          {book.genre && <span className="genre-pill">{book.genre}</span>}
          {book.publicationYear && <span className="book-year">{book.publicationYear}</span>}
        </div>
        <h3><AppLink to={`/books/${book.id}`}>{book.title}</AppLink></h3>
        <p className="book-card__author">by {book.author}</p>
        {book.description && <p className="book-card__description">{book.description}</p>}
        <div className="book-card__footer">
          <span><BookMarked size={14} /> {book.publisher || 'In the collection'}</span>
          <AppLink className="icon-link" to={`/books/${book.id}`} aria-label={`Read more about ${book.title}`}>
            <ArrowUpRight size={17} />
          </AppLink>
        </div>
      </div>
    </article>
  )
}
