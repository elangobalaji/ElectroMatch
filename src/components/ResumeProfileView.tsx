import React from 'react';
import { ArrowUpRight, FileText } from 'lucide-react';
import { RESUME_PROFILE } from '../data/resumeAndJobs';

interface ResumeProfileViewProps {
  customNotes: string;
  onCustomNotesChange: (notes: string) => void;
  onRunLiveScan: () => void;
  isScanning: boolean;
}

export const ResumeProfileView: React.FC<ResumeProfileViewProps> = ({
  customNotes,
  onCustomNotesChange,
  onRunLiveScan,
  isScanning,
}) => {
  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500 mb-1.5">
            Parsed Candidate Profile · {RESUME_PROFILE.location}
          </p>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">
            {RESUME_PROFILE.fullName}
          </h1>
          <p className="text-sm text-slate-600">{RESUME_PROFILE.headline}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={RESUME_PROFILE.pdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Open Attached PDF
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
          <a
            href={RESUME_PROFILE.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
          >
            elangobalaji.github.io
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* 4-Column Quantitative Proof Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-lg bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {RESUME_PROFILE.metrics.map((metric) => (
          <div key={metric.label} className="p-5">
            <p className="text-xs text-slate-500 mb-1">{metric.label}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mb-1">
              {metric.value}
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">{metric.detail}</p>
          </div>
        ))}
      </div>

      {/* Custom Search Steering Preferences */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Live Search Steering Notes
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Add preferences (e.g., visa sponsorship needs, preferred cities, target seniority, or specific techniques) to customize every live web job scan.
            </p>
          </div>
          <button
            type="button"
            onClick={onRunLiveScan}
            disabled={isScanning}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            {isScanning ? 'Scanning...' : 'Re-Scan With Notes'}
          </button>
        </div>
        <textarea
          rows={3}
          value={customNotes}
          onChange={(e) => onCustomNotesChange(e.target.value)}
          placeholder="Example: Prioritize English-speaking R&D or Failure Analysis roles in Germany and Singapore; open to senior battery scientist or metrology staff positions starting late 2026."
          className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        />
      </div>

      {/* Two-Column Core Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Technical Matrix */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Extracted Technical Capabilities
            </h2>
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {RESUME_PROFILE.skillGroups.map((group) => (
                <div key={group.category} className="p-4">
                  <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
                    {group.category}
                  </h3>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {group.items.join('  ·  ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Selected High-Impact Publications
            </h2>
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {RESUME_PROFILE.publications.map((pub, idx) => (
                <div key={idx} className="p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-medium text-slate-800">{pub.venue}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{pub.year}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pub.role}</span>
                  </div>
                  <p className="text-sm text-slate-900 leading-snug">{pub.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Education, Highlights & Grants */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-4">Education</h2>
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {RESUME_PROFILE.education.map((edu) => (
                <div key={edu.degree} className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-slate-900">{edu.degree}</span>
                    <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                      {edu.period}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-700 mb-1">{edu.institution}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{edu.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Career Differentiators
            </h2>
            <ul className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {RESUME_PROFILE.highlights.map((item, idx) => (
                <li key={idx} className="p-4 text-xs text-slate-700 leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Grants &amp; International Network
            </h2>
            <ul className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {RESUME_PROFILE.grants.map((grant, idx) => (
                <li key={idx} className="p-4 text-xs text-slate-700 leading-relaxed">
                  {grant}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
