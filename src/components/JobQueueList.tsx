import React from 'react';
import { ArrowUpRight, Bookmark, Check, RotateCcw, Search } from 'lucide-react';
import { JobMatch, JobStatus } from '../types';

export type SortMode = 'fit' | 'live' | 'country';

interface JobQueueListProps {
  jobs: JobMatch[];
  selectedJobId: string | null;
  onSelectJob: (id: string) => void;
  statuses: Record<string, JobStatus>;
  onToggleSave: (id: string) => void;
  onMarkApplied: (id: string) => void;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
  isScanning: boolean;
  dismissedCount: number;
  showDismissed: boolean;
  onToggleShowDismissed: () => void;
  onResetFilters: () => void;
  onRunLiveScan: () => void;
  activeTab: 'matches' | 'saved' | 'applied';
}

export const JobQueueList: React.FC<JobQueueListProps> = ({
  jobs,
  selectedJobId,
  onSelectJob,
  statuses,
  onToggleSave,
  onMarkApplied,
  sortMode,
  onSortModeChange,
  isScanning,
  dismissedCount,
  showDismissed,
  onToggleShowDismissed,
  onResetFilters,
  onRunLiveScan,
  activeTab,
}) => {
  return (
    <section
      aria-label="Matched roles queue"
      className="flex-1 min-w-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col"
    >
      {/* Queue Toolbar */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC]">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="font-mono tabular-nums font-medium text-slate-900">
            {jobs.length} {jobs.length === 1 ? 'role' : 'roles'}
          </span>
          {dismissedCount > 0 && activeTab === 'matches' && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onToggleShowDismissed}
                className="text-slate-600 hover:text-slate-900 underline underline-offset-2 transition-colors whitespace-nowrap"
              >
                {showDismissed ? 'Hide skipped' : `Show ${dismissedCount} skipped`}
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs text-slate-500 whitespace-nowrap">
            Sort by
          </label>
          <select
            id="sort-select"
            value={sortMode}
            onChange={(e) => onSortModeChange(e.target.value as SortMode)}
            className="text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            <option value="fit">Resume Fit</option>
            <option value="live">Live Web First</option>
            <option value="country">Region</option>
          </select>
        </div>
      </div>

      {/* Live Scan Skeleton Notice */}
      {isScanning && (
        <div className="px-5 py-4 border-b border-slate-200 bg-blue-50/40">
          <div className="flex items-center justify-between text-xs text-blue-900 mb-3">
            <span className="font-medium">
              Searching live web postings across target hubs against your resume...
            </span>
            <span className="font-mono text-blue-700">Google Search Grounding</span>
          </div>
          <div className="space-y-2.5">
            <div className="h-3.5 w-2/3 bg-slate-200/80 rounded animate-pulse" />
            <div className="h-3 w-1/2 bg-slate-200/60 rounded animate-pulse" />
          </div>
        </div>
      )}

      {/* Empty State */}
      {jobs.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-8 py-16 text-center">
          <Search className="w-7 h-7 text-slate-300 mb-3" aria-hidden="true" />
          <h3 className="text-base font-semibold text-slate-900 mb-1.5">
            {activeTab === 'saved'
              ? 'No saved roles yet'
              : activeTab === 'applied'
                ? 'No applications logged yet'
                : 'No roles match these filters'}
          </h3>
          <p className="text-sm text-slate-500 max-w-sm mb-5 leading-relaxed">
            {activeTab === 'saved'
              ? 'Bookmark promising openings while triaging your queue so you can batch-apply later.'
              : activeTab === 'applied'
                ? 'Click Apply on any role and mark it applied to track your outbound applications here.'
                : 'Broaden your region or track filters, or trigger a live web scan for fresh postings.'}
          </p>
          <div className="flex items-center gap-3">
            {activeTab === 'matches' && (
              <>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={onRunLiveScan}
                  disabled={isScanning}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  Scan Live Jobs
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 overflow-y-auto flex-1">
          {jobs.map((job) => {
            const isSelected = job.id === selectedJobId;
            const status = statuses[job.id] ?? 'new';
            const isDismissed = status === 'dismissed';

            return (
              <li
                key={job.id}
                onClick={() => onSelectJob(job.id)}
                className={`group relative px-5 py-4 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-blue-50/50'
                    : 'bg-white hover:bg-slate-50'
                } ${isDismissed ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    {/* Quiet 1-line unboxed metadata kicker */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mb-1">
                      <span className="font-medium text-slate-700">{job.company}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {job.city}, {job.country}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{job.industry}</span>
                      {job.sourceType === 'live-search' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-700 font-medium">Live web match</span>
                        </>
                      )}
                    </div>

                    {/* Primary role title */}
                    <h3
                      className={`text-[15px] font-semibold leading-snug mb-1.5 ${
                        isSelected ? 'text-blue-950' : 'text-slate-900'
                      }`}
                    >
                      {job.title}
                    </h3>

                    {/* Unboxed resume overlap skills */}
                    <p className="text-xs text-slate-600 line-clamp-1 mb-2">
                      {job.matchedSkills.join(' · ')}
                    </p>

                    {/* Footer metadata & quick inline status */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span>{job.track}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.postedLabel}</span>
                      {status === 'applied' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Applied
                          </span>
                        </>
                      )}
                      {status === 'saved' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 font-medium">Saved</span>
                        </>
                      )}
                      {status === 'dismissed' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-500 font-medium">Skipped</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right tabular fit readout & instant actions */}
                  <div className="shrink-0 flex flex-col items-end gap-2">
                    <div className="text-right">
                      <span
                        className={`text-sm font-mono font-semibold tabular-nums ${
                          job.fitScore >= 94
                            ? 'text-emerald-700'
                            : job.fitScore >= 89
                              ? 'text-blue-700'
                              : 'text-slate-700'
                        }`}
                      >
                        {job.fitScore}%
                      </span>
                      <span className="block text-[11px] font-mono text-slate-400">match</span>
                    </div>

                    <div
                      className="flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSave(job.id)}
                        aria-label={status === 'saved' ? 'Remove from saved' : 'Save role'}
                        title={status === 'saved' ? 'Saved' : 'Save role (S)'}
                        className={`p-1.5 rounded border transition-colors ${
                          status === 'saved'
                            ? 'border-amber-300 bg-amber-50 text-amber-800'
                            : 'border-slate-200 text-slate-400 hover:text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>

                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (status === 'new') {
                            onMarkApplied(job.id);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded hover:border-blue-600 hover:text-blue-700 transition-colors whitespace-nowrap"
                      >
                        Apply
                        <ArrowUpRight className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
