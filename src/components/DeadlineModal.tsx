import { useState, type FormEvent } from 'react'
import { KeyRound, Loader2 } from 'lucide-react'
import type { Deadline, DeadlineInput, DeadlineType } from '../types'
import { DEADLINE_TYPES, TYPE_LABELS } from '../types'
import { combineDateTime, toDateInput, toTimeInput } from '../lib/dates'
import { TYPE_DOT } from './ui'
import { SUBJECTS, isKnownSubject, normalizeSubject } from '../lib/subjects'
import Modal from './Modal'

interface Props {
  editing: Deadline | null
  needsPasscode: boolean
  defaultName: string
  onClose: () => void
  /** Should throw on failure; InvalidPasscodeError shows inline. */
  onSubmit: (input: DeadlineInput, passcode: string | null) => Promise<void>
}

const inputCls =
  'block w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 sm:text-sm'

export default function DeadlineModal({ editing, needsPasscode, defaultName, onClose, onSubmit }: Props) {
  const initialDue = editing ? new Date(editing.due_at) : null
  const [title, setTitle] = useState(editing?.title ?? '')
  const [subject, setSubject] = useState(editing ? normalizeSubject(editing.subject) : '')
  const [type, setType] = useState<DeadlineType>(editing?.type ?? 'assignment')
  const [date, setDate] = useState(initialDue ? toDateInput(initialDue) : toDateInput(new Date()))
  const [time, setTime] = useState(initialDue ? toTimeInput(initialDue) : '')
  const [notes, setNotes] = useState(editing?.notes ?? '')
  const [name, setName] = useState(editing ? editing.added_by : defaultName)
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState('')
  const [passcodeError, setPasscodeError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setPasscodeError('')
    if (!title.trim()) return setError('Please enter a title.')
    if (!subject.trim()) return setError('Please select a subject.')
    if (!name.trim()) return setError('Please enter your name.')
    if (!date) return setError('Please pick a due date.')
    if (needsPasscode && !passcode.trim()) return setPasscodeError('Enter the class passcode to save.')

    const input: DeadlineInput = {
      title: title.trim(),
      subject: subject.trim(),
      type,
      due_at: combineDateTime(date, time),
      notes: notes.trim(),
      added_by: name.trim(),
    }
    setSaving(true)
    try {
      await onSubmit(input, needsPasscode ? passcode.trim() : null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.'
      if (msg.includes('Invalid class passcode')) {
        setPasscodeError('That class passcode is incorrect. Please try again.')
      } else {
        setError(msg)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={editing ? 'Edit deadline' : 'Add deadline'}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="deadline-form"
            disabled={saving}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {editing ? 'Save changes' : 'Add deadline'}
          </button>
        </div>
      }
    >
      <form id="deadline-form" onSubmit={handleSubmit} noValidate className="min-w-0 space-y-4">
        <div>
          <label htmlFor="dl-title" className="mb-1 block text-sm font-semibold text-slate-700">
            Title
          </label>
          <input
            id="dl-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Chapter 5 worksheet"
            className={inputCls}
            maxLength={200}
          />
        </div>

        <div>
          <label htmlFor="dl-subject" className="mb-1 block text-sm font-semibold text-slate-700">
            Subject
          </label>
          <select
            id="dl-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            className={inputCls + ' appearance-none bg-[length:1rem] bg-[right_0.75rem_center] bg-no-repeat pr-10 ' + (subject ? '' : 'text-slate-400')}
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
            }}
          >
            <option value="" disabled>
              Select a subject
            </option>
            {subject && !isKnownSubject(subject) && <option value={subject}>{subject}</option>}
            {SUBJECTS.map((s) => (
              <option key={s} value={s} className="text-slate-900">
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="mb-1 block text-sm font-semibold text-slate-700">Type</span>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Type">
            {DEADLINE_TYPES.map((t) => {
              const active = type === t
              return (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setType(t)}
                  className={
                    'flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition ' +
                    (active
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-100'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')
                  }
                >
                  <span className={'h-2.5 w-2.5 rounded-full ' + TYPE_DOT[t]} />
                  {TYPE_LABELS[t]}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="dl-date" className="mb-1 block text-sm font-semibold text-slate-700">
              Due date
            </label>
            <input id="dl-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </div>
          <div className="min-w-0">
            <label htmlFor="dl-time" className="mb-1 block text-sm font-semibold text-slate-700">
              Time <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input id="dl-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputCls} />
          </div>
        </div>
        {!time && <p className="-mt-2 text-xs text-slate-400">No time? It defaults to 11:59 PM on the due date.</p>}

        <div>
          <label htmlFor="dl-notes" className="mb-1 block text-sm font-semibold text-slate-700">
            Notes <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="dl-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Details, chapters, links…"
            className={inputCls + ' resize-none'}
            maxLength={2000}
          />
        </div>

        <div>
          <label htmlFor="dl-name" className="mb-1 block text-sm font-semibold text-slate-700">
            Your name
          </label>
          <input
            id="dl-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Shown as “Added by …”"
            required
            autoComplete="name"
            className={inputCls}
            maxLength={60}
          />
        </div>

        {needsPasscode && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
            <label htmlFor="dl-pass" className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-indigo-800">
              <KeyRound className="h-4 w-4" aria-hidden />
              Class passcode
            </label>
            <input
              id="dl-pass"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Ask your class rep if you don't know it"
              autoComplete="off"
              className={inputCls}
            />
            <p className="mt-1 text-xs text-indigo-700/80">Saved on this device so you won't be asked again.</p>
            {passcodeError && <p className="mt-1 text-sm font-medium text-rose-600">{passcodeError}</p>}
          </div>
        )}
        {!needsPasscode && passcodeError && <p className="text-sm font-medium text-rose-600">{passcodeError}</p>}

        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{error}</p>}

      </form>
    </Modal>
  )
}
