'use client'

import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { Home, AlertTriangle, CheckCircle, Clock, MapPin, Camera, TrendingUp, Search, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { STORAGE_KEYS, type EscalatedIssue, type Issue } from '@/lib/types'
import { parseEscalatedIssues, readStoredJson, writeStoredJson } from '@/lib/storage'
import { useNow } from '@/lib/use-now'
import { useDialogA11y } from '@/lib/use-dialog'

export default function FLSPage() {
  const t = useTranslations()
  const params = useParams()
  const currentTime = useNow()
  const [issues, setIssues] = useState<Issue[]>([])
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null)
  const [showIssueModal, setShowIssueModal] = useState(false)
  const [flsNotes, setFlsNotes] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'escalated' | 'resolved'>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  // The chosen photo lives in this component only: an object URL from the
  // picked file, never uploaded and never written to storage.
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const closeIssueModal = useCallback(() => {
    setShowIssueModal(false)
    setPhoto(null)
  }, [])
  const issueDialog = useDialogA11y(showIssueModal, closeIssueModal)

  // Mock data for demonstration
  useEffect(() => {
    const loadMockData = () => {
      try {
        const mockIssues: Issue[] = [
          {
            id: '1',
            type: t('issueTypes.machineFault'),
            startTime: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
            workplace: 5,
            status: 'active',
            notes: 'Machine making strange noises'
          },
          {
            id: '2',
            type: t('issueTypes.noMaterials'),
            startTime: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
            workplace: 12,
            status: 'active',
            notes: 'Waiting for delivery'
          },
          {
            id: '3',
            type: t('issueTypes.safetyIssue'),
            startTime: new Date(Date.now() - 45 * 60 * 1000), // 45 minutes ago
            endTime: new Date(Date.now() - 20 * 60 * 1000), // 20 minutes ago
            duration: 25 * 60 * 1000, // 25 minutes
            workplace: 8,
            status: 'resolved',
            notes: 'Spill on floor',
            flsNotes: 'Cleaned up and marked area'
          }
        ]
        setIssues(mockIssues)
        setIsLoading(false)
      } catch (err) {
        console.error('Error loading mock data:', err)
        setError('Failed to load issues data')
        setIsLoading(false)
      }
    }

    loadMockData()
  }, [t])

  // Simulate new issues coming in
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const newIssue: Issue = {
          id: Date.now().toString(),
          type: t('issueTypes.conveyorStop'),
          startTime: new Date(),
          workplace: Math.floor(Math.random() * 20) + 1,
          status: 'active',
          notes: 'Conveyor belt stopped unexpectedly'
        }
        setIssues(prev => [newIssue, ...prev])
      } catch (err) {
        console.error('Error adding new issue:', err)
      }
    }, 30000) // New issue every 30 seconds for demo

    return () => clearInterval(interval)
  }, [t])

  // Memoize filtered issues for performance
  const filteredIssues = useMemo(() => {
    return issues.filter(issue => {
      const matchesStatus = filterStatus === 'all' || issue.status === filterStatus
      const matchesSearch = searchTerm === '' || 
        issue.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.notes?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.workplace.toString().includes(searchTerm)
      
      return matchesStatus && matchesSearch
    })
  }, [issues, filterStatus, searchTerm])

  // Memoize statistics for performance
  const stats = useMemo(() => {
    const activeCount = issues.filter(i => i.status === 'active').length
    const escalatedCount = issues.filter(i => i.status === 'escalated').length
    const resolvedCount = issues.filter(i => i.status === 'resolved').length
    const totalDuration = issues.filter(i => i.status === 'resolved').reduce((acc: number, issue) => 
      acc + (issue.duration || 0), 0)
    
    return {
      active: activeCount,
      escalated: escalatedCount,
      resolved: resolvedCount,
      totalDowntime: (totalDuration / (1000 * 60 * 60)).toFixed(1)
    }
  }, [issues])

  const resolveIssue = useCallback((issueId: string) => {
    try {
      setIssues(prev => prev.map(issue =>
        issue.id === issueId
          ? { ...issue, status: 'resolved', endTime: new Date(), duration: Date.now() - issue.startTime.getTime() }
          : issue
      ))
      setError(null)
    } catch (err) {
      console.error('Error resolving issue:', err)
      setError('Failed to resolve issue')
    }
  }, [])

  const escalateIssue = useCallback((issueId: string) => {
    try {
      const issue = issues.find(i => i.id === issueId)
      if (!issue) return

      const escalatedIssue: EscalatedIssue = {
        ...issue,
        status: 'escalated',
        escalatedBy: 'FLS User',
        escalatedAt: new Date()
      }

      setIssues(prev => prev.map(i => i.id === issueId ? escalatedIssue : i))

      // Store escalated issue in localStorage for admin access. Parse first so a
      // damaged entry cannot turn the whole list into an unreadable blob.
      const stored = readStoredJson(STORAGE_KEYS.escalatedIssues, parseEscalatedIssues, [])
      writeStoredJson(STORAGE_KEYS.escalatedIssues, [...stored, escalatedIssue])

      setError(null)
    } catch (err) {
      console.error('Error escalating issue:', err)
      setError('Failed to escalate issue')
    }
  }, [issues])

  const addFlsNotes = useCallback(() => {
    if (!selectedIssue || !flsNotes.trim()) {
      setError('Please enter some notes before saving')
      return
    }

    try {
      const noteText = flsNotes
      setIssues(prev => prev.map(issue =>
        issue.id === selectedIssue.id
          ? { ...issue, flsNotes: noteText }
          : issue
      ))
      // selectedIssue is a snapshot of the issue taken when the modal opened.
      // Without this it kept the pre-save flsNotes, so a later escalate
      // (which spreads selectedIssue for display) persisted the stale copy and
      // the notes just saved appeared lost.
      setSelectedIssue(prev => (prev && prev.id === selectedIssue.id
        ? { ...prev, flsNotes: noteText }
        : prev))
      setFlsNotes('')
      setError(null)
    } catch (err) {
      console.error('Error adding FLS notes:', err)
      setError('Failed to save notes')
    }
  }, [selectedIssue, flsNotes])

  // Free the preview when it is replaced or the screen goes away.
  useEffect(() => {
    if (!photo) return
    return () => URL.revokeObjectURL(photo.url)
  }, [photo])

  const choosePhoto = useCallback(() => {
    photoInput.current?.click()
  }, [])

  const onPhotoPicked = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Allow picking the same picture again later.
    event.target.value = ''
    if (!file || !file.type.startsWith('image/')) return
    setPhoto({ url: URL.createObjectURL(file), name: file.name })
  }, [])

  const removePhoto = useCallback(() => setPhoto(null), [])

  const formatDuration = useCallback((duration: number) => {
    const minutes = Math.floor(duration / (1000 * 60))
    const seconds = Math.floor((duration % (1000 * 60)) / 1000)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Auto-clear error after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(clearError, 5000)
      return () => clearTimeout(timer)
    }
  }, [error, clearError])

  if (isLoading) {
    // Keep the heading in the first paint: the loading state used to render a
    // bare spinner, so the server HTML for this screen had no <h1> at all.
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <Link href={`/${params.locale}`} className="btn-secondary" aria-label={t('a11y.goHome')}>
                <Home className="w-5 h-5" aria-hidden="true" />
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">{t('fls.title')}</h1>
            </div>
          </div>
          <div className="card flex items-center justify-center py-16">
            <div className="text-center">
              <div
                className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"
                aria-hidden="true"
              ></div>
              <p className="text-gray-600" role="status">{t('common.loading')}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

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

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Link href={`/${params.locale}`} className="btn-secondary" aria-label={t('a11y.goHome')}>
              <Home className="w-5 h-5" aria-hidden="true" />
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">{t('fls.title')}</h1>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{t('fls.activeIssues')}</p>
                <div className="text-2xl font-bold text-blue-600">
                  {stats.active}
                </div>
              </div>
              <AlertTriangle className="w-8 h-8 text-blue-500" aria-hidden="true" />
            </div>
          </div>
          
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{t('fls.escalated')}</p>
                <div className="text-2xl font-bold text-orange-600">
                  {stats.escalated}
                </div>
              </div>
              <TrendingUp className="w-8 h-8 text-orange-500" aria-hidden="true" />
            </div>
          </div>
          
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{t('fls.resolvedToday')}</p>
                <div className="text-2xl font-bold text-green-600">
                  {stats.resolved}
                </div>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" aria-hidden="true" />
            </div>
          </div>
          
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{t('fls.totalDowntime')}</p>
                <div className="text-2xl font-bold text-purple-600">
                  {stats.totalDowntime}h
                </div>
              </div>
              <Clock className="w-8 h-8 text-purple-500" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="card mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" aria-hidden="true" />
              <input
                type="text"
                placeholder={t('fls.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                aria-label={t('a11y.searchIssues')}
              />
            </div>
            
            <div className="flex space-x-2">
              {(['all', 'active', 'escalated', 'resolved'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors focus:outline-hidden focus:ring-2 focus:ring-blue-500 ${
                    filterStatus === status
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  aria-label={t('a11y.filterBy', { status: t(`filters.${status}`) })}
                  aria-pressed={filterStatus === status}
                >
                  {t(`filters.${status}`)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Issues List */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">{t('fls.issuesOverview')}</h2>
          
          {filteredIssues.length === 0 ? (
            <p className="text-gray-500 text-center py-8">{t('fls.noIssuesFound')}</p>
          ) : (
            <div className="space-y-3">
              {filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  onClick={() => {
                    setSelectedIssue(issue)
                    setPhoto(null)
                    setShowIssueModal(true)
                  }}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedIssue(issue)
                      setPhoto(null)
                      setShowIssueModal(true)
                    }
                  }}
                  role="button"
                  aria-label={t('a11y.viewIssue', { issue: issue.type, station: issue.workplace })}
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-3 h-3 rounded-full ${
                      issue.status === 'active' ? 'bg-blue-500' :
                      issue.status === 'resolved' ? 'bg-green-500' : 'bg-orange-500'
                    }`} aria-hidden="true"></div>
                    <div>
                      <p className="font-medium">{issue.type}</p>
                      <p className="text-sm text-gray-600">
                        <MapPin className="w-4 h-4 inline mr-1" aria-hidden="true" />
                        {t('worker.station')} {issue.workplace} • {issue.startTime.toLocaleTimeString()}
                      </p>
                      {issue.notes && (
                        <p className="text-sm text-gray-500 mt-1">{issue.notes}</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    {issue.status === 'active' ? (
                      <p className="text-sm text-gray-600">
                        {formatDuration(currentTime - issue.startTime.getTime())}
                      </p>
                    ) : issue.duration ? (
                      <p className="text-sm text-gray-600">
                        {formatDuration(issue.duration)}
                      </p>
                    ) : null}
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      issue.status === 'active' ? 'bg-blue-100 text-blue-800' :
                      issue.status === 'resolved' ? 'bg-green-100 text-green-800' :
                      'bg-orange-100 text-orange-800'
                    }`}>
                      {t(`status.${issue.status}`)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Issue Details Modal */}
      {showIssueModal && selectedIssue && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div
            {...issueDialog.panelProps}
            aria-labelledby="issue-dialog-title"
            className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 id="issue-dialog-title" className="text-lg font-semibold">{t('fls.issueDetails')}</h2>
              <button
                onClick={closeIssueModal}
                className="text-gray-400 hover:text-gray-600 focus:outline-hidden focus:ring-2 focus:ring-gray-500 rounded-sm"
                aria-label={t('a11y.closeDialog')}
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="font-medium">{selectedIssue.type}</p>
                <p className="text-sm text-gray-600">
                  {t('worker.station')} {selectedIssue.workplace} • {t('fls.started')} {selectedIssue.startTime.toLocaleTimeString()}
                </p>
              </div>
              
              {selectedIssue.notes && (
                <div>
                  <p className="font-medium text-sm text-gray-700">{t('fls.workerNotes')}</p>
                  <p className="text-sm text-gray-600">{selectedIssue.notes}</p>
                </div>
              )}
              
              {selectedIssue.flsNotes && (
                <div>
                  <p className="font-medium text-sm text-gray-700">{t('fls.flsNotes')}</p>
                  <p className="text-sm text-gray-600">{selectedIssue.flsNotes}</p>
                </div>
              )}
              
              <div>
                <p className="font-medium text-sm text-gray-700">{t('fls.flsNotes')}</p>
                <textarea
                  value={flsNotes}
                  onChange={(e) => setFlsNotes(e.target.value)}
                  placeholder={t('fls.addYourNotes')}
                  className="w-full p-3 border border-gray-300 rounded-lg resize-none h-24 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  aria-label={t('a11y.addFlsNotes')}
                />
              </div>
              
              <div className="flex flex-wrap gap-3">
                {/* The visible text is the accessible name, so it stays true when it changes. */}
                <button
                  type="button"
                  onClick={choosePhoto}
                  className="btn-secondary"
                >
                  <Camera className="w-4 h-4 mr-2" aria-hidden="true" />
                  {photo ? t('fls.changePhoto') : t('fls.takePhoto')}
                </button>
                {photo && (
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="btn-secondary"
                  >
                    <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                    {t('fls.removePhoto')}
                  </button>
                )}
                {selectedIssue.status === 'active' && (
                  <button
                    onClick={() => escalateIssue(selectedIssue.id)}
                    className="btn-secondary"
                    aria-label={t('a11y.escalate')}
                  >
                    <TrendingUp className="w-4 h-4 mr-2" aria-hidden="true" />
                    {t('fls.escalateToAdmin')}
                  </button>
                )}
                <button
                  onClick={addFlsNotes}
                  className="btn-primary"
                  aria-label={t('a11y.saveFlsNotes')}
                >
                  {t('fls.saveNotes')}
                </button>
                {selectedIssue.status === 'active' && (
                  <button
                    onClick={() => {
                      resolveIssue(selectedIssue.id)
                      closeIssueModal()
                    }}
                    className="btn-primary"
                    aria-label={t('a11y.resolveIssue')}
                  >
                    {t('fls.resolveIssue')}
                  </button>
                )}
              </div>

              {/* The picked picture stays here: shown from a blob URL, never sent anywhere. */}
              <input
                ref={photoInput}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                tabIndex={-1}
                onChange={onPhotoPicked}
              />
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element -- a blob URL from the file picker; next/image cannot optimise it and it never leaves the browser
                <img
                  src={photo.url}
                  alt={t('fls.photoPreview')}
                  className="max-h-48 w-auto rounded-lg border border-gray-200"
                />
              )}
              <p className="text-xs text-gray-500">{t('fls.photoStaysLocal')}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
