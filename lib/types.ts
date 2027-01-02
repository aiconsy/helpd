export type IssueStatus = 'active' | 'resolved' | 'escalated'

export interface Issue {
  id: string
  type: string
  startTime: Date
  endTime?: Date
  duration?: number
  notes?: string
  flsNotes?: string
  workplace: number
  status: IssueStatus
}

export interface EscalatedIssue extends Issue {
  status: 'escalated'
  escalatedBy: string
  escalatedAt: Date
}

export interface IssueType {
  id: string
  name: string
  color: string
  icon: string
  category?: string
  slaMinutes?: number
}

/** localStorage keys used by the prototype. Do not rename: old data must still load. */
export const STORAGE_KEYS = {
  workplace: 'helpd-workplace',
  issueHistory: 'helpd-issue-history',
  escalatedIssues: 'helpd-escalated-issues',
  settings: 'helpd-settings'
} as const
