import { CalendarCheck2, Download, Lock, LockOpen } from 'lucide-react'
import type { SyncStatus } from '../lib/api'

interface Props {
  status: SyncStatus
  demo: boolean
  unlocked: boolean
  canInstall: boolean
  onInstall: () => void
  onLockClick: () => void
}

function SyncBadge({ status, demo }: { status: SyncStatus; demo: boolean }) {
  if (demo) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Demo Mode
      </span>
    )
  }
  const map: Record<SyncStatus, { label: string; dot: string; text: string }> = {
    live: { label: 'Live', dot: 'bg-emerald-500', text: 'text-emerald-700' },
    connecting: { label: 'Connecting', dot: 'bg-slate-400 animate-pulse', text: 'text-slate-500' },
    offline: { label: 'Reconnecting', dot: 'bg-rose-500', text: 'text-rose-600' },
    demo: { label: 'Demo', dot: 'bg-amber-500', text: 'text-amber-700' },
  }
  const s = map[status]
  return (
    <span className={'inline-flex items-center gap-1.5 text-xs font-medium ' + s.text} title="Real-time sync status">
      <span className={'h-2 w-2 rounded-full ' + s.dot} />
      {s.label}
    </span>
  )
}

export default function Header({ status, demo, unlocked, canInstall, onInstall, onLockClick }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
            <CalendarCheck2 className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight tracking-tight">Class Deadlines</h1>
            <SyncBadge status={status} demo={demo} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Download className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Install App</span>
              <span className="sm:hidden">Install</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLockClick}
            aria-label={unlocked ? 'Class passcode saved. Tap to change or forget it.' : 'Enter class passcode'}
            title={unlocked ? 'Passcode saved — tap to change or forget' : 'Enter class passcode'}
            className={
              'inline-flex h-10 w-10 items-center justify-center rounded-lg border transition ' +
              (unlocked
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')
            }
          >
            {unlocked ? <LockOpen className="h-5 w-5" aria-hidden /> : <Lock className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </div>
    </header>
  )
}
