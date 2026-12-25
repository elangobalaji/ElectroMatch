import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { INITIAL_CURATED_JOBS, RESUME_PROFILE, TARGET_COUNTRIES } from './data/resumeAndJobs';
import { FilterSidebar } from './components/FilterSidebar';
import { JobQueueList, SortMode } from './components/JobQueueList';
import { JobDetailPanel } from './components/JobDetailPanel';
import { ResumeProfileView } from './components/ResumeProfileView';
import { JobMatch, JobStatus, RoleTrack, TargetCountry, TargetIndustry } from './types';

type NavTab = 'matches' | 'saved' | 'applied' | 'resume';

const STORAGE_KEYS = {
  statuses: 'electromatch_statuses_v1',
  liveJobs: 'electromatch_live_jobs_v1',
  customNotes: 'electromatch_custom_notes_v1',
  lastScan: 'electromatch_last_scan_v1',
};

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('matches');
  const [liveJobs, setLiveJobs] = useState<JobMatch[]>(() =>
    loadJsonStorage<JobMatch[]>(STORAGE_KEYS.liveJobs, [])
  );
  const [statuses, setStatuses] = useState<Record<string, JobStatus>>(() =>
    loadJsonStorage<Record<string, JobStatus>>(STORAGE_KEYS.statuses, {})
  );
  const [customNotes, setCustomNotes] = useState<string>(() =>
    loadJsonStorage<string>(STORAGE_KEYS.customNotes, '')
  );
  const [lastScannedAt, setLastScannedAt] = useState<string | null>(() =>
    loadJsonStorage<string | null>(STORAGE_KEYS.lastScan, null)
  );

  // Filters & sorting
  const [selectedCountry, setSelectedCountry] = useState<TargetCountry | 'All'>('All');
  const [selectedIndustry, setSelectedIndustry] = useState<TargetIndustry | 'All'>('All');
  const [selectedTrack, setSelectedTrack] = useState<RoleTrack | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('fit');
  const [showDismissed, setShowDismissed] = useState(false);

  // Live scan UI state
  const [liveScanFocus, setLiveScanFocus] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanBanner, setScanBanner] = useState<{ type: 'info' | 'error'; message: string } | null>(
    null
  );

  // Persist user state locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.statuses, JSON.stringify(statuses));
    } catch {
      // ignore quota errors
    }
  }, [statuses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.liveJobs, JSON.stringify(liveJobs));
    } catch {
      // ignore quota errors
    }
  }, [liveJobs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customNotes, JSON.stringify(customNotes));
    } catch {
      // ignore quota errors
    }
  }, [customNotes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lastScan, JSON.stringify(lastScannedAt));
    } catch {
      // ignore quota errors
    }
  }, [lastScannedAt]);

  // Combine newly discovered live roles + curated verified baseline roles (deduplicated by company+title)
  const allJobs = useMemo(() => {
    const merged: JobMatch[] = [...liveJobs];
    const seen = new Set(
      liveJobs.map((j) => `${j.company.toLowerCase()}::${j.title.toLowerCase()}`)
    );
    for (const curated of INITIAL_CURATED_JOBS) {
      const key = `${curated.company.toLowerCase()}::${curated.title.toLowerCase()}`;
      if (!seen.has(key)) {
        merged.push(curated);
      }
    }
    return merged;
  }, [liveJobs]);

  // Counts for top nav & sidebar
  const { savedCount, appliedCount, dismissedCount } = useMemo(() => {
    let saved = 0;
    let applied = 0;
    let dismissed = 0;
    for (const job of allJobs) {
      const st = statuses[job.id];
      if (st === 'saved') saved += 1;
      else if (st === 'applied') applied += 1;
      else if (st === 'dismissed') dismissed += 1;
    }
    return { savedCount: saved, appliedCount: applied, dismissedCount: dismissed };
  }, [allJobs, statuses]);

  // Tab-scoped jobs before country/industry/track filtering (for accurate sidebar country counts)
  const tabJobs = useMemo(() => {
    return allJobs.filter((job) => {
      const st = statuses[job.id] ?? 'new';
      if (activeTab === 'saved') return st === 'saved';
      if (activeTab === 'applied') return st === 'applied';
      if (!showDismissed && st === 'dismissed') return false;
      return true;
    });
  }, [allJobs, statuses, activeTab, showDismissed]);

  const countryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of TARGET_COUNTRIES) counts[c] = 0;
    for (const job of tabJobs) {
      if (selectedIndustry !== 'All' && job.industry !== selectedIndustry) continue;
      if (selectedTrack !== 'All' && job.track !== selectedTrack) continue;
      counts[job.country] = (counts[job.country] ?? 0) + 1;
    }
    return counts;
  }, [tabJobs, selectedIndustry, selectedTrack]);

  const totalScopeCount = useMemo(() => {
    return Object.values(countryCounts).reduce((acc, n) => acc + n, 0);
  }, [countryCounts]);

  // Filtered and sorted queue
  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tabJobs.filter((job) => {
      if (selectedCountry !== 'All' && job.country !== selectedCountry) return false;
      if (selectedIndustry !== 'All' && job.industry !== selectedIndustry) return false;
      if (selectedTrack !== 'All' && job.track !== selectedTrack) return false;
      if (q) {
        const haystack = [
          job.title,
          job.company,
          job.city,
          job.country,
          job.industry,
          job.track,
          job.summary,
          ...job.matchedSkills,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'live') {
        if (a.sourceType !== b.sourceType) {
          return a.sourceType === 'live-search' ? -1 : 1;
        }
        return b.fitScore - a.fitScore;
      }
      if (sortMode === 'country') {
        const cCmp = a.country.localeCompare(b.country);
        if (cCmp !== 0) return cCmp;
        return b.fitScore - a.fitScore;
      }
      return b.fitScore - a.fitScore;
    });
  }, [tabJobs, selectedCountry, selectedIndustry, selectedTrack, searchQuery, sortMode]);

  const [selectedJobId, setSelectedJobId] = useState<string | null>(
    INITIAL_CURATED_JOBS[0]?.id ?? null
  );

  // Keep selectedJobId aligned with filteredJobs
  useEffect(() => {
    if (filteredJobs.length === 0) {
      setSelectedJobId(null);
      return;
    }
    if (!selectedJobId || !filteredJobs.some((j) => j.id === selectedJobId)) {
      setSelectedJobId(filteredJobs[0].id);
    }
  }, [filteredJobs, selectedJobId]);

  const selectedJob = useMemo(
    () => filteredJobs.find((j) => j.id === selectedJobId) ?? null,
    [filteredJobs, selectedJobId]
  );

  const handleToggleSave = useCallback((id: string) => {
    setStatuses((prev) => ({
      ...prev,
      [id]: prev[id] === 'saved' ? 'new' : 'saved',
    }));
  }, []);

  const handleMarkApplied = useCallback((id: string) => {
    setStatuses((prev) => ({
      ...prev,
      [id]: prev[id] === 'applied' ? 'new' : 'applied',
    }));
  }, []);

  const handleSkipAndNext = useCallback(
    (id: string) => {
      const idx = filteredJobs.findIndex((j) => j.id === id);
      const nextJob = filteredJobs[idx + 1] ?? filteredJobs[idx - 1] ?? null;
      setStatuses((prev) => ({
        ...prev,
        [id]: 'dismissed',
      }));
      if (nextJob) {
        setSelectedJobId(nextJob.id);
      }
    },
    [filteredJobs]
  );

  const handleRestore = useCallback((id: string) => {
    setStatuses((prev) => ({
      ...prev,
      [id]: 'new',
    }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setSelectedCountry('All');
    setSelectedIndustry('All');
    setSelectedTrack('All');
    setSearchQuery('');
  }, []);

  // Live Google-Search-grounded job discovery
  const handleRunLiveScan = useCallback(async () => {
    if (isScanning) return;
    setIsScanning(true);
    setScanBanner(null);
    if (activeTab === 'resume') {
      setActiveTab('matches');
    }

    try {
      const response = await fetch('/api/jobs/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country: selectedCountry,
          industry: selectedIndustry,
          focusKeywords: liveScanFocus.trim(),
          customResumeNotes: customNotes.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Live web job search failed.');
      }

      const incoming: JobMatch[] = Array.isArray(data.jobs) ? data.jobs : [];
      if (incoming.length === 0) {
        setScanBanner({
          type: 'info',
          message: 'Scan finished, but no additional openings were returned for this filter combination.',
        });
      } else {
        setLiveJobs((prev) => {
          const existingKeys = new Set(
            prev.map((j) => `${j.company.toLowerCase()}::${j.title.toLowerCase()}`)
          );
          const fresh = incoming.filter(
            (j) => !existingKeys.has(`${j.company.toLowerCase()}::${j.title.toLowerCase()}`)
          );
          return [...fresh, ...prev].slice(0, 40);
        });
        setSortMode('live');
        setSelectedJobId(incoming[0].id);
        setLastScannedAt(data.scannedAt || new Date().toISOString());
        setScanBanner({
          type: 'info',
          message: `Found ${incoming.length} live web-grounded ${
            incoming.length === 1 ? 'role' : 'roles'
          } for ${selectedCountry === 'All' ? 'all 5 hubs' : selectedCountry}.`,
        });
      }
    } catch (err: unknown) {
      setScanBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to complete live job scan.',
      });
    } finally {
      setIsScanning(false);
    }
  }, [isScanning, activeTab, selectedCountry, selectedIndustry, liveScanFocus, customNotes]);

  // Rapid keyboard triage (J/K navigate, S save, A applied, X skip)
  useEffect(() => {
    if (activeTab === 'resume') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (filteredJobs.length === 0) return;

      const currentIdx = filteredJobs.findIndex((j) => j.id === selectedJobId);

      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx = Math.min(filteredJobs.length - 1, currentIdx + 1);
        setSelectedJobId(filteredJobs[nextIdx].id);
      } else if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx = Math.max(0, currentIdx - 1);
        setSelectedJobId(filteredJobs[prevIdx].id);
      } else if (selectedJobId) {
        if (e.key === 's' || e.key === 'S') {
          e.preventDefault();
          handleToggleSave(selectedJobId);
        } else if (e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          handleMarkApplied(selectedJobId);
        } else if (e.key === 'x' || e.key === 'X') {
          e.preventDefault();
          handleSkipAndNext(selectedJobId);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    filteredJobs,
    selectedJobId,
    handleToggleSave,
    handleMarkApplied,
    handleSkipAndNext,
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-5 lg:px-8 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('matches')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          ElectroMatch
        </button>

        {/* Zone 2: 4 clean single-line nav links */}
        <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => setActiveTab('matches')}
            className={`text-sm font-medium py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'matches'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Matches
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`text-sm font-medium py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'saved'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Saved ({savedCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('applied')}
            className={`text-sm font-medium py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'applied'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Applied ({appliedCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('resume')}
            className={`text-sm font-medium py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'resume'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Resume Profile
          </button>
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleRunLiveScan}
            disabled={isScanning}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            {isScanning ? 'Scanning Web...' : 'Scan Live Jobs'}
          </button>
        </div>
      </header>

      {/* Candidate Context Bar (Below Header, Clean Hairline Strip) */}
      {activeTab !== 'resume' && (
        <div className="bg-white border-b border-slate-200 px-5 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-slate-900">{RESUME_PROFILE.fullName}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>Ph.D. Chemical Engineering (Taiwan Tech)</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>Li-S &amp; Solid-State Batteries · Operando XAS/TXM/Raman</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono tabular-nums text-slate-500">
              {liveJobs.length > 0
                ? `${liveJobs.length} live-scanned + ${INITIAL_CURATED_JOBS.length} verified hub roles`
                : `${INITIAL_CURATED_JOBS.length} verified hub roles`}
            </span>
          </div>
          {lastScannedAt && (
            <span className="font-mono text-slate-400 tabular-nums">
              Last live scan: {new Date(lastScannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      )}

      {/* Live Scan Feedback Banner */}
      {scanBanner && (
        <div
          role={scanBanner.type === 'error' ? 'alert' : 'status'}
          className={`px-5 lg:px-8 py-2.5 text-xs border-b flex items-center justify-between gap-4 ${
            scanBanner.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-blue-50 border-blue-200 text-blue-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {scanBanner.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{scanBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setScanBanner(null)}
            className="text-current opacity-70 hover:opacity-100 font-medium whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content Stage */}
      {activeTab === 'resume' ? (
        <main className="flex-1">
          <ResumeProfileView
            customNotes={customNotes}
            onCustomNotesChange={setCustomNotes}
            onRunLiveScan={handleRunLiveScan}
            isScanning={isScanning}
          />
        </main>
      ) : (
        <main className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-105px)] lg:overflow-hidden">
          <FilterSidebar
            selectedCountry={selectedCountry}
            onSelectCountry={setSelectedCountry}
            selectedIndustry={selectedIndustry}
            onSelectIndustry={setSelectedIndustry}
            selectedTrack={selectedTrack}
            onSelectTrack={setSelectedTrack}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            countryCounts={countryCounts}
            totalActiveCount={totalScopeCount}
            liveScanFocus={liveScanFocus}
            onLiveScanFocusChange={setLiveScanFocus}
            onRunLiveScan={handleRunLiveScan}
            isScanning={isScanning}
          />

          <JobQueueList
            jobs={filteredJobs}
            selectedJobId={selectedJobId}
            onSelectJob={setSelectedJobId}
            statuses={statuses}
            onToggleSave={handleToggleSave}
            onMarkApplied={handleMarkApplied}
            sortMode={sortMode}
            onSortModeChange={setSortMode}
            isScanning={isScanning}
            dismissedCount={dismissedCount}
            showDismissed={showDismissed}
            onToggleShowDismissed={() => setShowDismissed((v) => !v)}
            onResetFilters={handleResetFilters}
            onRunLiveScan={handleRunLiveScan}
            activeTab={activeTab}
          />

          <JobDetailPanel
            job={selectedJob}
            status={selectedJob ? statuses[selectedJob.id] ?? 'new' : 'new'}
            onToggleSave={handleToggleSave}
            onMarkApplied={handleMarkApplied}
            onSkipAndNext={handleSkipAndNext}
            onRestore={handleRestore}
          />
        </main>
      )}
    </div>
  );
}
