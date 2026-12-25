import React from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { TARGET_COUNTRIES } from '../data/resumeAndJobs';
import { RoleTrack, TargetCountry, TargetIndustry } from '../types';

interface FilterSidebarProps {
  selectedCountry: TargetCountry | 'All';
  onSelectCountry: (country: TargetCountry | 'All') => void;
  selectedIndustry: TargetIndustry | 'All';
  onSelectIndustry: (industry: TargetIndustry | 'All') => void;
  selectedTrack: RoleTrack | 'All';
  onSelectTrack: (track: RoleTrack | 'All') => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  countryCounts: Record<string, number>;
  totalActiveCount: number;
  liveScanFocus: string;
  onLiveScanFocusChange: (val: string) => void;
  onRunLiveScan: () => void;
  isScanning: boolean;
}

const TRACK_OPTIONS: Array<{ value: RoleTrack | 'All'; label: string }> = [
  { value: 'All', label: 'All Tracks' },
  { value: 'Industry R&D', label: 'Industry R&D' },
  { value: 'Failure Analysis & Metrology', label: 'Failure Analysis' },
  { value: 'National Lab & Postdoc', label: 'Lab & Postdoc' },
];

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  selectedCountry,
  onSelectCountry,
  selectedIndustry,
  onSelectIndustry,
  selectedTrack,
  onSelectTrack,
  searchQuery,
  onSearchQueryChange,
  countryCounts,
  totalActiveCount,
  liveScanFocus,
  onLiveScanFocusChange,
  onRunLiveScan,
  isScanning,
}) => {
  return (
    <aside className="w-full lg:w-[264px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white">
      <div className="p-5 space-y-6">
        {/* Quick filter search */}
        <div>
          <label
            htmlFor="role-search"
            className="block text-xs font-medium text-slate-500 mb-2"
          >
            Filter matches
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="role-search"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="TSMC, Li-S, XAS, Raman..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
            />
          </div>
        </div>

        {/* Target Hubs */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Target Regions</span>
            <span className="text-xs font-mono tabular-nums text-slate-400">5 hubs</span>
          </div>
          <div className="space-y-0.5" role="radiogroup" aria-label="Filter by country">
            <button
              type="button"
              onClick={() => onSelectCountry('All')}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors text-left ${
                selectedCountry === 'All'
                  ? 'bg-slate-900 text-white font-medium'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="truncate">All Target Hubs</span>
              <span
                className={`text-xs font-mono tabular-nums ${
                  selectedCountry === 'All' ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                {totalActiveCount}
              </span>
            </button>

            {TARGET_COUNTRIES.map((country) => {
              const active = selectedCountry === country;
              const count = countryCounts[country] ?? 0;
              return (
                <button
                  key={country}
                  type="button"
                  onClick={() => onSelectCountry(country)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors text-left ${
                    active
                      ? 'bg-slate-900 text-white font-medium'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{country}</span>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Industry Filter */}
        <div className="pt-4 border-t border-slate-200">
          <span className="block text-xs font-medium text-slate-500 mb-2">Industry</span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
            {(['All', 'Battery', 'Semiconductor'] as const).map((ind) => {
              const active = selectedIndustry === ind;
              return (
                <button
                  key={ind}
                  type="button"
                  onClick={() => onSelectIndustry(ind)}
                  className={`px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ind === 'Semiconductor' ? 'Semi' : ind}
                </button>
              );
            })}
          </div>
        </div>

        {/* Role Track Filter */}
        <div className="pt-4 border-t border-slate-200">
          <span className="block text-xs font-medium text-slate-500 mb-2">Role Track</span>
          <div className="space-y-1">
            {TRACK_OPTIONS.map((opt) => {
              const active = selectedTrack === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onSelectTrack(opt.value)}
                  className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-800 font-medium'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Targeted Live Web Scan */}
        <div className="pt-4 border-t border-slate-200">
          <label
            htmlFor="live-focus"
            className="block text-xs font-medium text-slate-500 mb-1.5"
          >
            Live Web Search Focus
          </label>
          <p className="text-xs text-slate-500 mb-2.5 leading-relaxed">
            Pull recent openings from the web for{' '}
            <span className="text-slate-800 font-medium">
              {selectedCountry === 'All' ? 'all 5 hubs' : selectedCountry}
            </span>
            {selectedIndustry !== 'All' ? ` (${selectedIndustry})` : ''}.
          </p>
          <input
            id="live-focus"
            type="text"
            value={liveScanFocus}
            onChange={(e) => onLiveScanFocusChange(e.target.value)}
            placeholder="Optional: solid-state, Raman..."
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 mb-2.5"
          />
          <button
            type="button"
            onClick={onRunLiveScan}
            disabled={isScanning}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            {isScanning ? 'Searching live roles...' : 'Scan Selected Scope'}
          </button>
        </div>

        {/* Keyboard Triage Legend */}
        <div className="pt-4 border-t border-slate-200 hidden lg:block">
          <span className="block text-xs font-medium text-slate-500 mb-2">Quick Triage Keys</span>
          <div className="space-y-1.5 text-xs text-slate-500">
            <div className="flex items-center justify-between">
              <span>Next / Previous role</span>
              <span className="font-mono text-slate-700">J / K</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Save for later</span>
              <span className="font-mono text-slate-700">S</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Mark applied</span>
              <span className="font-mono text-slate-700">A</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Skip &amp; move on</span>
              <span className="font-mono text-slate-700">X</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
