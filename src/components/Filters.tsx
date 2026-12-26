import { Eye, EyeOff, Search, X } from 'lucide-react'
import type { DeadlineType } from '../types'

export type TypeFilter = 'all' | DeadlineType

interface Props {
  search: string
  onSearch: (v: string) => void
  typeFilter: TypeFilter
  onTypeFilter: (v: TypeFilter) => void
  subjects: string[]
  subjectFilter: string
  onSubjectFilter: (v: string) => void
  showPast: boolean
  onShowPast: (v: boolean) => void
  pastCount: number
}

const TYPE_PILLS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'test', label: 'Tests' },
  { value: 'assignment', label: 'Assignments' },
  { value: 'project', label: 'Projects' },
  { value: 'other', label: 'Other' },
]

export default function Filters(p: Props) {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          type="search"
          value={p.search}
          onChange={(e) => p.onSearch(e.target.value)}
          placeholder="Search title, subject or notes…"
          aria-label="Search deadlines"
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-base shadow-sm sm:text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
        {p.search && (
          <button
            type="button"
            onClick={() => p.onSearch('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filter by type">
        {TYPE_PILLS.map((t) => {
          const active = p.typeFilter === t.value
          return (
            <button
              key={t.value}
              type="button"
              aria-pressed={active}
              onClick={() => p.onTypeFilter(t.value)}
              className={
                'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ' +
                (active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100')
              }
            >
              {t.label}
            </button>
          )
        })}
      </div>

      {p.subjects.length > 0 && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filter by subject">
          {['', ...p.subjects].map((s) => {
            const active = p.subjectFilter === s
            return (
              <button
                key={s || '__all'}
                type="button"
                aria-pressed={active}
                onClick={() => p.onSubjectFilter(s)}
                className={
                  'shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ' +
                  (active
                    ? 'bg-indigo-600 text-white'
                    : 'border border-indigo-100 bg-indigo-50/60 text-indigo-700 hover:bg-indigo-100')
                }
              >
                {s || 'All subjects'}
              </button>
            )
          })}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => p.onShowPast(!p.showPast)}
          aria-pressed={p.showPast}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          {p.showPast ? <EyeOff className="h-3.5 w-3.5" aria-hidden /> : <Eye className="h-3.5 w-3.5" aria-hidden />}
          {p.showPast ? 'Hide past' : 'Show past'}
          {p.pastCount > 0 && <span className="rounded-full bg-slate-200 px-1.5 text-[11px] text-slate-600">{p.pastCount}</span>}
        </button>
      </div>
    </div>
  )
}
