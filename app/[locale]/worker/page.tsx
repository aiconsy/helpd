'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Home, AlertTriangle, Clock, MapPin, MessageSquare } from 'lucide-react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { STORAGE_KEYS, type Issue, type IssueType } from '@/lib/types'
import {
  parseIssueHistory,
  parseWorkplace,
  useStoredJson,
  writeStoredJson
} from '@/lib/storage'
import { useNow } from '@/lib/use-now'
import { useDialogA11y } from '@/lib/use-dialog'

type ConnectionStatus = 'connected' | 'unstable' | 'offline'

export default function WorkerPage() {
  const t = useTranslations()
  const params = useParams()
  const currentTime = useNow()

  // Workplace and history are read straight from localStorage (an external
  // store) instead of being copied into state by an effect. The old version ran
  // a "save" effect before the "load" effect had finished, so a reload could
  // write defaults over the saved history.
  const workplace = useStoredJson(STORAGE_KEYS.workplace, parseWorkplace, 1)
  const issueHistory = useStoredJson<Issue[]>(
    STORAGE_KEYS.issueHistory,
    parseIssueHistory,
    []
  )
  const activeIssue = useMemo(
    () => issueHistory.find((issue) => issue.status === 'active') ?? null,
    [issueHistory]
  )

  const [showWorkplaceModal, setShowWorkplaceModal] = useState(false)
  const [showNotesModal, setShowNotesModal] = useState(false)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const closeWorkplaceModal = useCallback(() => setShowWorkplaceModal(false), [])
  const closeNotesModal = useCallback(() => setShowNotesModal(false), [])
  const workplaceDialog = useDialogA11y(showWorkplaceModal, closeWorkplaceModal)
  const notesDialog = useDialogA11y(showNotesModal, closeNotesModal)

  const setWorkplace = useCallback((station: number) => {
    writeStoredJson(STORAGE_KEYS.workplace, station)
  }, [])

  const saveHistory = useCallback((issues: Issue[]) => {
    writeStoredJson(STORAGE_KEYS.issueHistory, issues)
  }, [])

  // Demo only: the prototype has no backend, so the connection indicator fakes
  // a changing link status.
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('connected')
  useEffect(() => {
    const interval = setInterval(() => {
      const statuses: ConnectionStatus[] = ['connected', 'unstable', 'offline']
      setConnectionStatus(statuses[Math.floor(Math.random() * statuses.length)])
    }, 10000) // Change every 10 seconds for demo

    return () => clearInterval(interval)
  }, [])

  // Clear a message after a few seconds so it cannot pile up.
  useEffect(() => {
    if (!error) return
    const timer = setTimeout(() => setError(null), 5000)
    return () => clearTimeout(timer)
  }, [error])

  const issueTypes: IssueType[] = useMemo(
    () => [
      { id: 'no-materials', name: t('issueTypes.noMaterials'), color: 'bg-red-500', icon: '📦' },
      { id: 'machine-fault', name: t('issueTypes.machineFault'), color: 'bg-orange-500', icon: '⚙️' },
      { id: 'conveyor-stop', name: t('issueTypes.conveyorStop'), color: 'bg-yellow-500', icon: '🔄' },
      { id: 'safety-issue', name: t('issueTypes.safetyIssue'), color: 'bg-red-600', icon: '⚠️' },
      { id: 'break-time', name: t('issueTypes.breakTime'), color: 'bg-blue-500', icon: '☕' },
      { id: 'quality-issue', name: t('issueTypes.qualityIssue'), color: 'bg-purple-500', icon: '🔍' }
    ],
    [t]
  )

  const startIssue = useCallback(
    (issueType: IssueType) => {
      if (activeIssue) {
        setError('You already have an active issue. Please stop the current timer first.')
        return
      }

      const newIssue: Issue = {
        id: Date.now().toString(),
        type: issueType.name,
        startTime: new Date(),
        workplace,
        status: 'active'
      }

      saveHistory([newIssue, ...issueHistory])
      setError(null)
    },
    [activeIssue, issueHistory, saveHistory, workplace]
  )

  const stopIssue = useCallback(() => {
    if (!activeIssue) return

    const updatedIssue: Issue = {
      ...activeIssue,
      endTime: new Date(),
      duration: Date.now() - activeIssue.startTime.getTime(),
      status: 'resolved'
    }

    saveHistory(
      issueHistory.map((issue) => (issue.id === activeIssue.id ? updatedIssue : issue))
    )
    setError(null)
  }, [activeIssue, issueHistory, saveHistory])

  const requestHelp = useCallback(() => {
    if (!activeIssue) {
      setError('No active issue to request help for')
      return
    }

    // Simulate help request
    alert('Help request sent to FLS!')
    setError(null)
  }, [activeIssue])

  const addNotes = useCallback(() => {
    if (!activeIssue || !notes.trim()) {
      setError('Please enter some notes before saving')
      return
    }

    const updatedIssue: Issue = { ...activeIssue, notes }

    saveHistory(
      issueHistory.map((issue) => (issue.id === activeIssue.id ? updatedIssue : issue))
    )
    setNotes('')
    closeNotesModal()
    setError(null)
  }, [activeIssue, closeNotesModal, issueHistory, notes, saveHistory])

  const formatDuration = useCallback((duration: number) => {
    const minutes = Math.floor(duration / (1000 * 60))
    const seconds = Math.floor((duration % (1000 * 60)) / 1000)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }, [])

  const getStatusColor = useCallback((status: ConnectionStatus) => {
    switch (status) {
      case 'connected': return 'status-green'
      case 'unstable': return 'status-yellow'
      case 'offline': return 'status-red'
      default: return 'status-green'
    }
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      {/* Error Banner */}
      {error && (
        <div role="alert" className="fixed top-0 left-0 right-0 bg-red-500 text-white p-3 text-center z-50">
          <div className="flex items-center justify-center space-x-2">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            <span>{error}</span>
            <button
              onClick={clearError}
              className="ml-2 text-white hover:text-red-100"
              aria-label={t('a11y.dismissError')}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Link href={`/${params.locale}`} className="btn-secondary" aria-label={t('a11y.goHome')}>
              <Home className="w-5 h-5" aria-hidden="true" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{t('worker.title')}</h1>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>{t('worker.station')} {workplace}</span>
                <button
                  onClick={() => setShowWorkplaceModal(true)}
                  className="text-blue-600 hover:text-blue-800 underline focus:outline-hidden focus:ring-2 focus:ring-blue-500 rounded-sm"
                >
                  {t('worker.selectWorkplace')}
                </button>
              </div>
            </div>
          </div>

          {/* Connection Status */}
          <div className="flex items-center space-x-2">
            <div className={`status-indicator ${getStatusColor(connectionStatus)}`} aria-hidden="true"></div>
            <span className="text-sm text-gray-600">
              {t(`worker.connectionStatus.${connectionStatus}`)}
            </span>
          </div>
        </div>

        {/* Active Issue Display */}
        {activeIssue && (
          <div className="card mb-6 bg-yellow-50 border-yellow-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-yellow-800">{t('worker.activeIssue')}</h2>
                <p className="text-yellow-700">{activeIssue.type}</p>
                <p className="text-sm text-yellow-600">
                  {t('worker.startedAt')} {activeIssue.startTime.toLocaleTimeString()}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-yellow-800">
                  <Clock className="w-6 h-6 inline mr-2" aria-hidden="true" />
                  {formatDuration(currentTime - activeIssue.startTime.getTime())}
                </div>
                <div className="flex space-x-2 mt-2">
                  <button
                    onClick={() => setShowNotesModal(true)}
                    className="btn-secondary text-sm"
                    aria-label={t('a11y.addNotes')}
                  >
                    <MessageSquare className="w-4 h-4 mr-1" aria-hidden="true" />
                    {t('worker.addNotes')}
                  </button>
                  <button
                    onClick={requestHelp}
                    className="btn-primary text-sm"
                    aria-label={t('a11y.requestHelp')}
                  >
                    <AlertTriangle className="w-4 h-4 mr-1" aria-hidden="true" />
                    {t('worker.requestHelp')}
                  </button>
                  <button
                    onClick={stopIssue}
                    className="btn-danger text-sm"
                    aria-label={t('a11y.stopTimer')}
                  >
                    {t('worker.stopTimer')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Issue Buttons */}
        <div className="card mb-6">
          <h2 className="text-xl font-semibold mb-4">{t('worker.reportIssue')}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {issueTypes.map((issueType) => (
              <button
                key={issueType.id}
                onClick={() => startIssue(issueType)}
                disabled={!!activeIssue}
                className={`${issueType.color} text-white p-4 rounded-lg text-center transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
                aria-label={t('a11y.reportIssue', { issue: issueType.name })}
              >
                <div className="text-2xl mb-2" aria-hidden="true">{issueType.icon}</div>
                <div className="font-medium">{issueType.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Issues */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">{t('worker.recentIssues')}</h2>
          {issueHistory.length === 0 ? (
            <p className="text-gray-500 text-center py-8">{t('worker.noIssues')}</p>
          ) : (
            <div className="space-y-3">
              {issueHistory.slice(0, 5).map((issue) => (
                <div key={issue.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">{issue.type}</p>
                    <p className="text-sm text-gray-600">
                      {issue.startTime.toLocaleTimeString()} - {issue.workplace}
                    </p>
                    {issue.notes && (
                      <p className="text-sm text-gray-500 mt-1">{issue.notes}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      issue.status === 'active' ? 'bg-yellow-100 text-yellow-800' :
                      issue.status === 'resolved' ? 'bg-green-100 text-green-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {t(`status.${issue.status}`)}
                    </span>
                    {issue.duration ? (
                      <p className="text-sm text-gray-600 mt-1">
                        {formatDuration(issue.duration)}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Workplace Selection Modal */}
      {showWorkplaceModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div
            {...workplaceDialog.panelProps}
            aria-labelledby="workplace-dialog-title"
            className="bg-white rounded-lg p-6 max-w-md w-full mx-4"
          >
            <h2 id="workplace-dialog-title" className="text-lg font-semibold mb-4">{t('worker.selectWorkplace')}</h2>
            <div className="grid grid-cols-5 gap-2 mb-4 max-h-60 overflow-y-auto">
              {Array.from({ length: 100 }, (_, i) => i + 1).map((station) => (
                <button
                  key={station}
                  onClick={() => {
                    setWorkplace(station)
                    closeWorkplaceModal()
                  }}
                  className={`p-2 rounded border focus:outline-hidden focus:ring-2 focus:ring-blue-500 ${
                    workplace === station
                      ? 'bg-blue-500 text-white border-blue-500'
                      : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                  }`}
                  aria-label={t('a11y.selectStation', { station })}
                  aria-pressed={workplace === station}
                >
                  {station}
                </button>
              ))}
            </div>
            <button
              onClick={closeWorkplaceModal}
              className="btn-secondary w-full"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}

      {/* Notes Modal */}
      {showNotesModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div
            {...notesDialog.panelProps}
            aria-labelledby="notes-dialog-title"
            className="bg-white rounded-lg p-6 max-w-md w-full mx-4"
          >
            <h2 id="notes-dialog-title" className="text-lg font-semibold mb-4">{t('worker.notes')}</h2>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('worker.describeIssue')}
              className="w-full p-3 border border-gray-300 rounded-lg resize-none h-32 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              aria-label={t('a11y.issueDescription')}
            />
            <div className="flex space-x-3 mt-4">
              <button
                onClick={closeNotesModal}
                className="btn-secondary flex-1"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={addNotes}
                className="btn-primary flex-1"
              >
                {t('worker.saveNotes')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
