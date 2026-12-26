import type { Deadline, DeadlineInput } from '../types'
import { demoStore } from './storage'
import { addDays } from './dates'
import { normalizeSubject } from './subjects'

export const DEMO_PASSCODE = 'class2026'

function at(dayOffset: number, hour: number, minute: number): string {
  const d = addDays(new Date(), dayOffset)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

function sampleDeadlines(): Deadline[] {
  const created = new Date().toISOString()
  return [
    {
      id: 'demo-1',
      title: 'Chapter 5 worksheet — Quadratic Equations',
      subject: 'MAE11',
      type: 'assignment',
      due_at: at(0, 23, 59),
      notes: 'Exercises 5.2 and 5.3 in the notebook.',
      added_by: 'Aarav',
      created_at: created,
    },
    {
      id: 'demo-2',
      title: 'Unit Test: Light — Reflection & Refraction',
      subject: 'ETC15',
      type: 'test',
      due_at: at(1, 9, 0),
      notes: 'Bring a ruler and pencil. Syllabus: ray diagrams and lens formula.',
      added_by: 'Class Rep',
      created_at: created,
    },
    {
      id: 'demo-3',
      title: 'Science project model submission',
      subject: 'CYE12',
      type: 'project',
      due_at: at(4, 15, 30),
      notes: 'Groups of 3. Reference: https://www.khanacademy.org/science',
      added_by: 'Meera',
      created_at: created,
    },
    {
      id: 'demo-4',
      title: 'Return signed consent form for field trip',
      subject: 'PLC14',
      type: 'other',
      due_at: at(8, 8, 30),
      notes: 'Hand it to the class teacher.',
      added_by: 'Class Rep',
      created_at: created,
    },
  ]
}

function isDeadlineArray(v: unknown): v is Deadline[] {
  return Array.isArray(v) && v.every((x) => x && typeof x === 'object' && 'id' in x && 'due_at' in x)
}

export function loadDemo(): Deadline[] {
  const stored = demoStore.get()
  if (isDeadlineArray(stored)) return stored.map((d) => ({ ...d, subject: normalizeSubject(d.subject) }))
  const seeded = sampleDeadlines()
  demoStore.set(seeded)
  return seeded
}

function save(list: Deadline[]) {
  demoStore.set(list)
  return list
}

function checkPasscode(passcode: string) {
  if (passcode !== DEMO_PASSCODE) throw new Error('Invalid class passcode')
}

export function demoAdd(passcode: string, input: DeadlineInput): Deadline[] {
  checkPasscode(passcode)
  const row: Deadline = { ...input, id: 'demo-' + crypto.randomUUID(), created_at: new Date().toISOString() }
  return save([...loadDemo(), row])
}

export function demoUpdate(passcode: string, id: string, input: DeadlineInput): Deadline[] {
  checkPasscode(passcode)
  return save(loadDemo().map((d) => (d.id === id ? { ...d, ...input } : d)))
}

export function demoDelete(passcode: string, id: string): Deadline[] {
  checkPasscode(passcode)
  return save(loadDemo().filter((d) => d.id !== id))
}
