import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  FileText,
  Globe,
  Loader2,
  X,
} from 'lucide-react';
import { JobMatch, JobStatus, TailoredPitch } from '../types';

interface JobDetailPanelProps {
  job: JobMatch | null;
  status: JobStatus;
  onToggleSave: (id: string) => void;
  onMarkApplied: (id: string) => void;
  onSkipAndNext: (id: string) => void;
  onRestore: (id: string) => void;
}

export const JobDetailPanel: React.FC<JobDetailPanelProps> = ({
  job,
  status,
  onToggleSave,
  onMarkApplied,
  onSkipAndNext,
  onRestore,
}) => {
  const [pitchByJobId, setPitchByJobId] = useState<Record<string, TailoredPitch>>({});
  const [pitchLoading, setPitchLoading] = useState(false);
  const [pitchError, setPitchError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPitchError(null);
    setCopied(false);
  }, [job?.id]);

  if (!job) {
    return (
      <aside className="w-full lg:w-[440px] xl:w-[480px] shrink-0 bg-[#F8FAFC] p-8 flex flex-col items-center justify-center text-center">
        <FileText className="w-8 h-8 text-slate-300 mb-3" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-slate-900 mb-1">Select a role to inspect</h3>
        <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
          Click any match in the queue to review exact resume evidence, verified career links, and generate a tailored outreach pitch.
        </p>
      </aside>
    );
  }

  const currentPitch = pitchByJobId[job.id];

  const handleGeneratePitch = async () => {
    setPitchLoading(true);
    setPitchError(null);
    try {
      const response = await fetch('/api/jobs/pitch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate tailored pitch.');
      }
      setPitchByJobId((prev) => ({
        ...prev,
        [job.id]: {
          hook: data.hook,
          keyBullets: Array.isArray(data.keyBullets) ? data.keyBullets : [],
          interviewAngle: data.interviewAngle,
        },
      }));
    } catch (err: unknown) {
      setPitchError(err instanceof Error ? err.message : 'Unable to generate pitch.');
    } finally {
      setPitchLoading(false);
    }
  };

  const handleCopyPitch = async () => {
    if (!currentPitch) return;
    const text = [
      currentPitch.hook,
      '',
      'Key Resume Highlights:',
      ...currentPitch.keyBullets.map((b) => `- ${b}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <aside
      aria-label="Selected role inspection panel"
      className="w-full lg:w-[440px] xl:w-[490px] shrink-0 bg-[#F8FAFC] lg:overflow-y-auto"
    >
      <div className="p-6 space-y-6">
        {/* Header Metadata */}
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-2">
            <span className="font-semibold text-slate-800">{job.company}</span>
            <span aria-hidden="true">·</span>
            <span>
              {job.city}, {job.country}
            </span>
            <span aria-hidden="true">·</span>
            <span>{job.industry}</span>
          </div>

          <h2 className="text-xl font-bold text-slate-900 leading-snug mb-2">
            {job.title}
          </h2>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="font-mono tabular-nums font-semibold text-blue-700">
              {job.fitScore}% resume fit
            </span>
            <span aria-hidden="true">·</span>
            <span>{job.track}</span>
            <span aria-hidden="true">·</span>
            <span>{job.postedLabel}</span>
          </div>
        </div>

        {/* Primary Action Strip */}
        <div className="space-y-2.5 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (status === 'new') onMarkApplied(job.id);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              Open Application Portal
              <ArrowUpRight className="w-4 h-4" />
            </a>

            <a
              href={job.secondarySearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="View recent 30-day postings on LinkedIn for this employer and role"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              LinkedIn 30d
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Triage Workflow Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onMarkApplied(job.id)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                status === 'applied'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              {status === 'applied' ? 'Applied' : 'Mark Applied'}
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(job.id)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                status === 'saved'
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {status === 'saved' ? 'Saved' : 'Save'}
            </button>

            {status === 'dismissed' ? (
              <button
                type="button"
                onClick={() => onRestore(job.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Restore
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSkipAndNext(job.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Skip &amp; Next
              </button>
            )}
          </div>
        </div>

        {/* Role Overview */}
        <div>
          <h3 className="text-xs font-semibold text-slate-500 mb-2">Role Scope</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{job.summary}</p>
        </div>

        {/* Direct Resume Alignment */}
        <div className="pt-5 border-t border-slate-200">
          <h3 className="text-xs font-semibold text-slate-500 mb-3">
            Why Your Resume Fits
          </h3>
          <ol className="space-y-3">
            {job.resumeEvidence.map((item, index) => (
              <li key={index} className="flex items-start gap-3 text-sm text-slate-800 leading-relaxed">
                <span className="font-mono text-xs text-slate-400 pt-0.5 tabular-nums shrink-0">
                  0{index + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>

          <div className="mt-4 pt-4 border-t border-slate-200/70">
            <span className="block text-xs text-slate-500 mb-1.5">Matched Resume Skills</span>
            <p className="text-xs font-medium text-slate-800 leading-relaxed">
              {job.matchedSkills.join('  ·  ')}
            </p>
          </div>
        </div>

        {/* Tailored Outreach Pitch Generator */}
        <div className="pt-5 border-t border-slate-200">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h3 className="text-xs font-semibold text-slate-500">
              Tailored Application Brief
            </h3>
            {currentPitch && (
              <button
                type="button"
                onClick={handleCopyPitch}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Note'}
              </button>
            )}
          </div>

          {!currentPitch ? (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-600 leading-relaxed">
                Generate a 3-sentence cover-letter hook and the top 3 resume bullets to lead with for{' '}
                <span className="font-medium text-slate-800">{job.company}</span>.
              </p>
              {pitchError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  {pitchError}
                </p>
              )}
              <button
                type="button"
                onClick={handleGeneratePitch}
                disabled={pitchLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {pitchLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Drafting tailored brief...
                  </>
                ) : (
                  <>
                    Draft Tailored Pitch
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4 text-sm">
              <div>
                <span className="block text-xs font-medium text-slate-500 mb-1">
                  Outreach / Cover Note Hook
                </span>
                <p className="text-slate-800 leading-relaxed bg-white border border-slate-200 rounded-md p-3.5">
                  {currentPitch.hook}
                </p>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-500 mb-1.5">
                  Top Resume Bullets to Emphasize
                </span>
                <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                  {currentPitch.keyBullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono text-slate-400 shrink-0">—</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-500 mb-1">
                  Technical Screen Angle
                </span>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {currentPitch.interviewAngle}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Grounding Citations / Source Links */}
        {job.citations && job.citations.length > 0 && (
          <div className="pt-5 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-500 mb-2.5">
              Verified Sources &amp; Portals
            </h3>
            <ul className="space-y-1.5">
              {job.citations.map((c, idx) => (
                <li key={`${c.url}-${idx}`}>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:underline break-all"
                  >
                    <Globe className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span>{c.title || c.url}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
};
