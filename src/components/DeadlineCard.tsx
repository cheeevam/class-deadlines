import { Check, Clock, Pencil, Trash2, User } from 'lucide-react'
import type { Deadline } from '../types'
import { TYPE_LABELS } from '../types'
import { countdown, formatDue } from '../lib/dates'
import { Linkified, TYPE_BADGE } from './ui'

interface Props {
  deadline: Deadline
  now: Date
  done: boolean
  onToggleDone: () => void
  onEdit: () => void
  onDelete: () => void
}

const TONE: Record<string, string> = {
  overdue: 'bg-rose-600 text-white',
  today: 'bg-rose-100 text-rose-700',
  soon: 'bg-orange-100 text-orange-700',
  later: 'bg-slate-100 text-slate-600',
  past: 'bg-slate-200 text-slate-600',
}

export default function DeadlineCard({ deadline: d, now, done, onToggleDone, onEdit, onDelete }: Props) {
  const cd = countdown(d, now)
  return (
    <article
      className={
        'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition ' + (done ? 'opacity-60' : '')
      }
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={done ? 'Mark as not done (only for you)' : 'Mark as done (only for you)'}
          title="Personal — only you see this"
          onClick={onToggleDone}
          className={
            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition ' +
            (done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 bg-white hover:border-emerald-400')
          }
        >
          {done && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={'rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ring-1 ring-inset ' + TYPE_BADGE[d.type]}>
              {TYPE_LABELS[d.type]}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{d.subject}</span>
            <span className={'ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ' + TONE[cd.tone]}>{cd.label}</span>
          </div>

          <h3 className={'mt-2 text-base font-semibold leading-snug text-slate-900 ' + (done ? 'line-through decoration-slate-400' : '')}>
            {d.title}
          </h3>

          {d.notes && (
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              <Linkified text={d.notes} />
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              {formatDue(d.due_at)}
            </span>
            {d.added_by && (
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5" aria-hidden />
                Added by {d.added_by}
              </span>
            )}
            {done && <span className="font-semibold text-emerald-600">Done by you</span>}
          </div>
        </div>
      </div>

      <div className="mt-3 flex justify-end gap-1 border-t border-slate-100 pt-2">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
          Delete
        </button>
      </div>
    </article>
  )
}
