export type DeadlineType = 'assignment' | 'test' | 'project' | 'other'

export interface Deadline {
  id: string
  title: string
  subject: string
  type: DeadlineType
  due_at: string
  notes: string
  added_by: string
  created_at: string
}

export interface DeadlineInput {
  title: string
  subject: string
  type: DeadlineType
  due_at: string
  notes: string
  added_by: string
}

export const DEADLINE_TYPES: DeadlineType[] = ['assignment', 'test', 'project', 'other']

export const TYPE_LABELS: Record<DeadlineType, string> = {
  assignment: 'Assignment',
  test: 'Test',
  project: 'Project',
  other: 'Other',
}
