import type { DeadlineType } from '../types'

export const TYPE_BADGE: Record<DeadlineType, string> = {
  test: 'bg-rose-100 text-rose-700 ring-rose-200',
  assignment: 'bg-indigo-100 text-indigo-700 ring-indigo-200',
  project: 'bg-violet-100 text-violet-700 ring-violet-200',
  other: 'bg-amber-100 text-amber-800 ring-amber-200',
}

export const TYPE_DOT: Record<DeadlineType, string> = {
  test: 'bg-rose-500',
  assignment: 'bg-indigo-500',
  project: 'bg-violet-500',
  other: 'bg-amber-500',
}

export const COMMON_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Science',
  'English',
  'History',
  'Geography',
  'Civics',
  'Economics',
  'Computer Science',
  'Hindi',
  'Kannada',
  'Sanskrit',
  'French',
  'General',
]

const URL_RE = /(https?:\/\/[^\s<>"']+)/g

/** Render text with URLs turned into safe clickable links. */
export function Linkified({ text }: { text: string }) {
  const parts = text.split(URL_RE)
  return (
    <>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-800"
            onClick={(e) => e.stopPropagation()}
          >
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}
