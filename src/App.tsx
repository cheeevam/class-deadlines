import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CalendarX2, Info, Loader2, Plus, RefreshCw } from 'lucide-react'
import type { Deadline, DeadlineInput } from './types'
import {
  addDeadline,
  deleteDeadline,
  fetchDeadlines,
  InvalidPasscodeError,
  subscribeDeadlines,
  updateDeadline,
  type SyncStatus,
} from './lib/api'
import { isSupabaseConfigured } from './lib/supabase'
import { DEMO_PASSCODE } from './lib/demo'
import { doneStore, nameStore, passcodeStore } from './lib/storage'
import { dayDiff, GROUP_LABELS, GROUP_ORDER, groupFor, type GroupKey } from './lib/dates'
import Header from './components/Header'
import SummaryStrip from './components/SummaryStrip'
import Filters, { type TypeFilter } from './components/Filters'
import DeadlineCard from './components/DeadlineCard'
import DeadlineModal from './components/DeadlineModal'
import PasscodeModal from './components/PasscodeModal'
import Modal from './components/Modal'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type PendingAction = { kind: 'edit'; deadline: Deadline } | { kind: 'delete'; deadline: Deadline }

const demo = !isSupabaseConfigured

export default function App() {
  const [deadlines, setDeadlines] = useState<Deadline[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [status, setStatus] = useState<SyncStatus>(demo ? 'demo' : 'connecting')
  const [now, setNow] = useState(() => new Date())

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [showPast, setShowPast] = useState(false)

  const [done, setDone] = useState<Set<string>>(() => doneStore.get())
  const [passcode, setPasscode] = useState(() => passcodeStore.get())
  const unlocked = passcode.length > 0

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Deadline | null>(null)
  const [pending, setPending] = useState<PendingAction | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Deadline | null>(null)
  const [lockOpen, setLockOpen] = useState(false)
  const [toast, setToast] = useState('')

  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2500)
  }, [])

  const reload = useCallback(async () => {
    try {
      const list = await fetchDeadlines()
      setDeadlines(list)
      setLoadError('')
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load deadlines.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load + realtime subscription
  useEffect(() => {
    void reload()
    const unsub = subscribeDeadlines(() => void reload(), setStatus)
    return unsub
  }, [reload])

  // Refresh when the tab becomes visible again, and tick the clock every minute.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setNow(new Date())
        void reload()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    const tick = window.setInterval(() => setNow(new Date()), 60_000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(tick)
    }
  }, [reload])

  // PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
    }
    const installed = () => setInstallEvent(null)
    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('appinstalled', installed)
    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])

  async function handleInstall() {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
  }

  function rememberPasscode(p: string) {
    passcodeStore.set(p)
    setPasscode(p)
  }

  function forgetPasscode() {
    passcodeStore.clear()
    setPasscode('')
    setLockOpen(false)
    showToast('Passcode forgotten on this device')
  }

  const subjects = useMemo(() => {
    const set = new Set<string>()
    for (const d of deadlines) if (d.subject.trim()) set.add(d.subject.trim())
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [deadlines])

  // If the selected subject disappears, reset the filter.
  useEffect(() => {
    if (subjectFilter && !subjects.includes(subjectFilter)) setSubjectFilter('')
  }, [subjects, subjectFilter])

  const summary = useMemo(() => {
    let todayTomorrow = 0
    let thisWeek = 0
    let upcomingTests = 0
    for (const d of deadlines) {
      const due = new Date(d.due_at)
      if (due.getTime() < now.getTime()) continue
      const diff = dayDiff(due, now)
      if (diff <= 1) todayTomorrow++
      if (diff <= 7) thisWeek++
      if (d.type === 'test') upcomingTests++
    }
    return { todayTomorrow, thisWeek, upcomingTests }
  }, [deadlines, now])

  const pastCount = useMemo(() => deadlines.filter((d) => groupFor(d, now) === 'past').length, [deadlines, now])

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = deadlines.filter((d) => {
      if (typeFilter !== 'all' && d.type !== typeFilter) return false
      if (subjectFilter && d.subject.trim() !== subjectFilter) return false
      if (q && ![d.title, d.subject, d.notes].some((f) => f.toLowerCase().includes(q))) return false
      return true
    })
    const sorted = [...filtered].sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
    const map = new Map<GroupKey, Deadline[]>()
    for (const d of sorted) {
      const g = groupFor(d, now)
      if (g === 'past' && !showPast) continue
      const arr = map.get(g) ?? []
      arr.push(d)
      map.set(g, arr)
    }
    return GROUP_ORDER.filter((g) => map.has(g)).map((g) => ({ key: g, items: map.get(g) as Deadline[] }))
  }, [deadlines, search, typeFilter, subjectFilter, showPast, now])

  const visibleCount = groups.reduce((n, g) => n + g.items.length, 0)

  function toggleDone(id: string) {
    setDone((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      doneStore.set(next)
      return next
    })
  }

  function openAdd() {
    setEditing(null)
    setFormOpen(true)
  }

  function requestEdit(d: Deadline) {
    if (!unlocked) setPending({ kind: 'edit', deadline: d })
    else {
      setEditing(d)
      setFormOpen(true)
    }
  }

  function requestDelete(d: Deadline) {
    if (!unlocked) setPending({ kind: 'delete', deadline: d })
    else setConfirmDelete(d)
  }

  async function handleFormSubmit(input: DeadlineInput, typedPasscode: string | null) {
    const pc = typedPasscode ?? passcode
    try {
      if (editing) await updateDeadline(pc, editing.id, input)
      else await addDeadline(pc, input)
    } catch (e) {
      if (e instanceof InvalidPasscodeError && typedPasscode === null) {
        // Saved passcode no longer works (e.g. it was changed) — forget it and ask again next time.
        passcodeStore.clear()
        setPasscode('')
      }
      throw e
    }
    if (typedPasscode) rememberPasscode(typedPasscode)
    if (input.added_by) nameStore.set(input.added_by)
    setFormOpen(false)
    setEditing(null)
    showToast(editing ? 'Deadline updated' : 'Deadline added')
    await reload()
  }

  async function performDelete(d: Deadline, pc: string) {
    try {
      await deleteDeadline(pc, d.id)
    } catch (e) {
      if (e instanceof InvalidPasscodeError) {
        passcodeStore.clear()
        setPasscode('')
      }
      throw e
    }
    setConfirmDelete(null)
    showToast('Deadline deleted')
    await reload()
  }

  return (
    <div className="min-h-screen pb-28">
      <Header
        status={status}
        demo={demo}
        unlocked={unlocked}
        canInstall={installEvent !== null}
        onInstall={() => void handleInstall()}
        onLockClick={() => setLockOpen(true)}
      />

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        {demo && (
          <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>
              <span className="font-semibold">Demo Mode:</span> Supabase isn't connected yet, so these are sample
              deadlines saved only on this device. Connect Supabase (see the README) to share live updates with
              classmates. Demo passcode: <span className="font-mono font-semibold">{DEMO_PASSCODE}</span>
            </p>
          </div>
        )}

        <SummaryStrip
          todayTomorrow={summary.todayTomorrow}
          thisWeek={summary.thisWeek}
          upcomingTests={summary.upcomingTests}
        />

        <Filters
          search={search}
          onSearch={setSearch}
          typeFilter={typeFilter}
          onTypeFilter={setTypeFilter}
          subjects={subjects}
          subjectFilter={subjectFilter}
          onSubjectFilter={setSubjectFilter}
          showPast={showPast}
          onShowPast={setShowPast}
          pastCount={pastCount}
        />

        {loadError && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <span>Couldn't load deadlines: {loadError}</span>
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 shadow-sm"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            Loading deadlines…
          </div>
        ) : visibleCount === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <CalendarX2 className="mb-3 h-10 w-10 text-slate-300" aria-hidden />
            <p className="font-semibold text-slate-700">
              {deadlines.length === 0 ? 'No deadlines yet' : 'Nothing matches your filters'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {deadlines.length === 0
                ? 'Tap “Add Deadline” to add the first one for your class.'
                : pastCount > 0 && !showPast
                  ? 'Try clearing filters or turning on “Show past”.'
                  : 'Try clearing the search or filters.'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {groups.map((g) => (
              <section key={g.key} aria-labelledby={'group-' + g.key}>
                <div className="mb-2 flex items-center gap-2 px-1">
                  <h2
                    id={'group-' + g.key}
                    className={
                      'text-sm font-bold uppercase tracking-wide ' +
                      (g.key === 'overdue' ? 'text-rose-600' : g.key === 'past' ? 'text-slate-400' : 'text-slate-600')
                    }
                  >
                    {GROUP_LABELS[g.key]}
                  </h2>
                  <span className="rounded-full bg-slate-200/70 px-2 text-xs font-semibold text-slate-600">
                    {g.items.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {g.items.map((d) => (
                    <DeadlineCard
                      key={d.id}
                      deadline={d}
                      now={now}
                      done={done.has(d.id)}
                      onToggleDone={() => toggleDone(d.id)}
                      onEdit={() => requestEdit(d)}
                      onDelete={() => requestDelete(d)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <button
        type="button"
        onClick={openAdd}
        className="fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-300/60 transition hover:bg-indigo-700 active:scale-95 sm:right-6"
        style={{ bottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
      >
        <Plus className="h-5 w-5" aria-hidden />
        Add Deadline
      </button>

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {formOpen && (
        <DeadlineModal
          editing={editing}
          subjects={subjects}
          needsPasscode={!unlocked}
          defaultName={nameStore.get()}
          onClose={() => {
            setFormOpen(false)
            setEditing(null)
          }}
          onSubmit={handleFormSubmit}
        />
      )}

      {pending && (
        <PasscodeModal
          title={pending.kind === 'edit' ? 'Enter passcode to edit' : 'Enter passcode to delete'}
          description="Only classmates with the class passcode can change deadlines. It's saved on this device afterwards."
          unlocked={false}
          confirmLabel="Continue"
          onClose={() => setPending(null)}
          onConfirm={async (pc) => {
            rememberPasscode(pc)
            const action = pending
            setPending(null)
            if (action.kind === 'edit') {
              setEditing(action.deadline)
              setFormOpen(true)
            } else {
              setConfirmDelete(action.deadline)
            }
          }}
        />
      )}

      {confirmDelete && (
        <Modal title="Delete deadline?" onClose={() => setConfirmDelete(null)}>
          <p className="text-sm text-slate-600">
            “<span className="font-semibold text-slate-900">{confirmDelete.title}</span>” will be removed for everyone in
            the class. This can't be undone.
          </p>
          <DeleteActions
            onCancel={() => setConfirmDelete(null)}
            onDelete={() => performDelete(confirmDelete, passcode)}
            onBadPasscode={() => {
              const d = confirmDelete
              setConfirmDelete(null)
              setPending({ kind: 'delete', deadline: d })
            }}
          />
        </Modal>
      )}

      {lockOpen && (
        <PasscodeModal
          title="Class passcode"
          description={
            unlocked
              ? 'You can change deadlines on this device. Forget the passcode if this is a shared device.'
              : 'Enter the class passcode once to add, edit or delete deadlines. Viewing never needs a passcode.'
          }
          unlocked={unlocked}
          confirmLabel="Save"
          onClose={() => setLockOpen(false)}
          onForget={forgetPasscode}
          onConfirm={async (pc) => {
            rememberPasscode(pc)
            setLockOpen(false)
            showToast('Passcode saved on this device')
          }}
        />
      )}
    </div>
  )
}

function DeleteActions({
  onCancel,
  onDelete,
  onBadPasscode,
}: {
  onCancel: () => void
  onDelete: () => Promise<void>
  onBadPasscode: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <div className="mt-4 space-y-3">
      {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setError('')
            try {
              await onDelete()
            } catch (e) {
              if (e instanceof InvalidPasscodeError) {
                onBadPasscode()
                return
              }
              setError(e instanceof Error ? e.message : 'Could not delete.')
            } finally {
              setBusy(false)
            }
          }}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Delete
        </button>
      </div>
    </div>
  )
}
