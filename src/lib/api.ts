import type { Deadline, DeadlineInput } from '../types'
import { supabase } from './supabase'
import { demoAdd, demoDelete, demoUpdate, loadDemo } from './demo'
import { normalizeSubject } from './subjects'

export class InvalidPasscodeError extends Error {
  constructor() {
    super('Invalid class passcode')
    this.name = 'InvalidPasscodeError'
  }
}

function normalize(row: Record<string, unknown>): Deadline {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    subject: normalizeSubject(String(row.subject ?? '')),
    type: (row.type as Deadline['type']) ?? 'other',
    due_at: String(row.due_at),
    notes: String(row.notes ?? ''),
    added_by: String(row.added_by ?? ''),
    created_at: String(row.created_at ?? ''),
  }
}

function rethrow(error: { message?: string } | null): never {
  const msg = error?.message ?? 'Something went wrong'
  if (msg.includes('Invalid class passcode')) throw new InvalidPasscodeError()
  throw new Error(msg)
}

export async function fetchDeadlines(): Promise<Deadline[]> {
  if (!supabase) return loadDemo()
  const { data, error } = await supabase.from('deadlines').select('*').order('due_at', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => normalize(r as Record<string, unknown>))
}

export async function addDeadline(passcode: string, input: DeadlineInput): Promise<void> {
  if (!supabase) {
    try {
      demoAdd(passcode, input)
    } catch (e) {
      rethrow(e as { message?: string })
    }
    return
  }
  const { error } = await supabase.rpc('add_deadline', {
    p_passcode: passcode,
    p_title: input.title,
    p_subject: input.subject,
    p_type: input.type,
    p_due_at: input.due_at,
    p_notes: input.notes,
    p_added_by: input.added_by,
  })
  if (error) rethrow(error)
}

export async function updateDeadline(passcode: string, id: string, input: DeadlineInput): Promise<void> {
  if (!supabase) {
    try {
      demoUpdate(passcode, id, input)
    } catch (e) {
      rethrow(e as { message?: string })
    }
    return
  }
  const { error } = await supabase.rpc('update_deadline', {
    p_passcode: passcode,
    p_id: id,
    p_title: input.title,
    p_subject: input.subject,
    p_type: input.type,
    p_due_at: input.due_at,
    p_notes: input.notes,
    p_added_by: input.added_by,
  })
  if (error) rethrow(error)
}

export async function deleteDeadline(passcode: string, id: string): Promise<void> {
  if (!supabase) {
    try {
      demoDelete(passcode, id)
    } catch (e) {
      rethrow(e as { message?: string })
    }
    return
  }
  const { error } = await supabase.rpc('delete_deadline', { p_passcode: passcode, p_id: id })
  if (error) rethrow(error)
}

export type SyncStatus = 'connecting' | 'live' | 'offline' | 'demo'

/** Subscribe to realtime changes on deadlines. Returns an unsubscribe function. */
export function subscribeDeadlines(onChange: () => void, onStatus: (s: SyncStatus) => void): () => void {
  if (!supabase) {
    onStatus('demo')
    return () => {}
  }
  const client = supabase
  onStatus('connecting')
  const channel = client
    .channel('public:deadlines')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'deadlines' }, () => onChange())
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') onStatus('live')
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') onStatus('offline')
    })
  return () => {
    void client.removeChannel(channel)
  }
}
