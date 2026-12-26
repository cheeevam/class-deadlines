import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import Modal from './Modal'

interface Props {
  title: string
  description: string
  unlocked: boolean
  confirmLabel?: string
  danger?: boolean
  onClose: () => void
  /** Receives the passcode to use (saved one if already unlocked and no new one typed). Throws on failure. */
  onConfirm: (passcode: string) => Promise<void>
  onForget?: () => void
}

export default function PasscodeModal({
  title,
  description,
  unlocked,
  confirmLabel = 'Save',
  danger,
  onClose,
  onConfirm,
  onForget,
}: Props) {
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!passcode.trim()) {
      setError('Please enter the class passcode.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onConfirm(passcode.trim())
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.'
      setError(msg.includes('Invalid class passcode') ? 'That class passcode is incorrect. Please try again.' : msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="mb-4 text-sm text-slate-600">{description}</p>
      {unlocked && onForget ? (
        <div className="space-y-3">
          <div className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
            The class passcode is saved on this device.
          </div>
          <form onSubmit={submit} className="space-y-2">
            <label htmlFor="pc-new" className="block text-sm font-semibold text-slate-700">
              Replace with a different passcode
            </label>
            <input
              id="pc-new"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              autoComplete="off"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 sm:text-sm"
            />
            {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onForget}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Forget passcode
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                Update
              </button>
            </div>
          </form>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Class passcode"
            aria-label="Class passcode"
            autoComplete="off"
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 sm:text-sm"
          />
          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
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
              disabled={busy}
              className={
                'inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ' +
                (danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700')
              }
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {confirmLabel}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
