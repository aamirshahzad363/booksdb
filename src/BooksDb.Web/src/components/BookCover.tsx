import { BookOpen } from 'lucide-react'

const coverStyles = ['cover--blue', 'cover--silver', 'cover--sky', 'cover--navy', 'cover--ice']

interface BookCoverProps {
  title: string
  author: string
  index?: number
  large?: boolean
}

export function BookCover({ title, author, index = 0, large = false }: BookCoverProps) {
  const coverStyle = coverStyles[index % coverStyles.length]

  return (
    <div className={`book-cover ${coverStyle}${large ? ' book-cover--large' : ''}`} aria-label={`Book cover for ${title}`}>
      <BookOpen size={large ? 30 : 24} strokeWidth={1.5} aria-hidden="true" />
      <span className="book-cover__rule" />
      <span className="book-cover__title">{title}</span>
      <span className="book-cover__author">{author}</span>
    </div>
  )
}
