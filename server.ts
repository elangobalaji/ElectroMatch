import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { RESUME_SUMMARY_FOR_AI } from './src/data/resumeAndJobs';
import type { GroundingCitation, JobMatch, RoleTrack, TargetCountry, TargetIndustry } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const VALID_COUNTRIES: TargetCountry[] = [
  'Taiwan',
  'Singapore',
  'Germany',
  'United Kingdom',
  'Australia',
];

const VALID_INDUSTRIES: TargetIndustry[] = ['Battery', 'Semiconductor'];
const VALID_TRACKS: RoleTrack[] = [
  'Industry R&D',
  'Failure Analysis & Metrology',
  'National Lab & Postdoc',
];

function normalizeCountry(raw: unknown, fallback: TargetCountry): TargetCountry {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('taiwan')) return 'Taiwan';
  if (s.includes('singapore')) return 'Singapore';
  if (s.includes('germany') || s.includes('deutschland')) return 'Germany';
  if (s.includes('uk') || s.includes('united kingdom') || s.includes('britain') || s.includes('england')) {
    return 'United Kingdom';
  }
  if (s.includes('australia')) return 'Australia';
  return fallback;
}

function normalizeIndustry(raw: unknown, fallback: TargetIndustry): TargetIndustry {
  const s = String(raw || '').toLowerCase();
  if (s.includes('semi') || s.includes('fab') || s.includes('chip') || s.includes('metrology') || s.includes('wafer')) {
    return 'Semiconductor';
  }
  if (s.includes('batt') || s.includes('electro') || s.includes('energy') || s.includes('cell')) {
    return 'Battery';
  }
  return fallback;
}

function normalizeTrack(raw: unknown): RoleTrack {
  const s = String(raw || '').toLowerCase();
  if (s.includes('failure') || s.includes('metrology') || s.includes('pfa') || s.includes('analysis')) {
    return 'Failure Analysis & Metrology';
  }
  if (s.includes('postdoc') || s.includes('lab') || s.includes('fellow') || s.includes('institute') || s.includes('academic')) {
    return 'National Lab & Postdoc';
  }
  return 'Industry R&D';
}

function isSafeHttpUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractJsonBlock(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const startArr = candidate.indexOf('[');
    const endArr = candidate.lastIndexOf(']');
    if (startArr !== -1 && endArr > startArr) {
      return JSON.parse(candidate.slice(startArr, endArr + 1));
    }
    const startObj = candidate.indexOf('{');
    const endObj = candidate.lastIndexOf('}');
    if (startObj !== -1 && endObj > startObj) {
      return JSON.parse(candidate.slice(startObj, endObj + 1));
    }
    throw new Error('Model returned unparseable JSON payload');
  }
}

function extractCitationsFromSteps(steps: unknown): GroundingCitation[] {
  const seen = new Set<string>();
  const citations: GroundingCitation[] = [];
  if (!Array.isArray(steps)) return citations;

  for (const step of steps) {
    if (step && typeof step === 'object' && (step as { type?: string }).type === 'model_output') {
      const content = (step as { content?: unknown[] }).content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (block && typeof block === 'object' && (block as { type?: string }).type === 'text') {
          const annotations = (block as { annotations?: unknown[] }).annotations;
          if (!Array.isArray(annotations)) continue;
          for (const ann of annotations) {
            if (
              ann &&
              typeof ann === 'object' &&
              (ann as { type?: string }).type === 'url_citation' &&
              isSafeHttpUrl((ann as { url?: string }).url)
            ) {
              const url = (ann as { url: string }).url;
              if (!seen.has(url)) {
                seen.add(url);
                citations.push({
                  url,
                  title: (ann as { title?: string }).title,
                });
              }
            }
          }
        }
      }
    }
  }
  return citations;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Live Google-Search-grounded job discovery route
  app.post('/api/jobs/search', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.',
        });
      }

      const requestedCountry = typeof req.body?.country === 'string' ? req.body.country : 'All';
      const requestedIndustry = typeof req.body?.industry === 'string' ? req.body.industry : 'All';
      const focusKeywords = typeof req.body?.focusKeywords === 'string' ? req.body.focusKeywords.slice(0, 240) : '';
      const customResumeNotes =
        typeof req.body?.customResumeNotes === 'string' ? req.body.customResumeNotes.slice(0, 1200) : '';

      const countriesScope =
        requestedCountry !== 'All' && VALID_COUNTRIES.includes(requestedCountry as TargetCountry)
          ? requestedCountry
          : VALID_COUNTRIES.join(', ');

      const industryScope =
        requestedIndustry !== 'All' && VALID_INDUSTRIES.includes(requestedIndustry as TargetIndustry)
          ? requestedIndustry
          : 'Battery / Energy Storage AND Semiconductor (Failure Analysis, Materials Characterization, Metrology)';

      const fallbackCountry: TargetCountry = VALID_COUNTRIES.includes(requestedCountry as TargetCountry)
        ? (requestedCountry as TargetCountry)
        : 'Taiwan';
      const fallbackIndustry: TargetIndustry = VALID_INDUSTRIES.includes(requestedIndustry as TargetIndustry)
        ? (requestedIndustry as TargetIndustry)
        : 'Battery';

      const prompt = `Search the live web for 6 to 8 RECENT, REAL, currently active or recently posted (late 2025 / 2026) job openings or career-portal roles that closely match this Ph.D. candidate's resume.

TARGET COUNTRIES: ${countriesScope}
TARGET INDUSTRIES: ${industryScope}
${focusKeywords ? `EXTRA USER FOCUS KEYWORDS: ${focusKeywords}` : ''}

CANDIDATE RESUME SUMMARY:
${RESUME_SUMMARY_FOR_AI}
${customResumeNotes ? `\nADDITIONAL CANDIDATE PREFERENCES/NOTES:\n${customResumeNotes}` : ''}

REQUIREMENTS:
1. Use Google Search to find genuine, recent job openings or active recruiting requisitions at real employers (e.g., TSMC, ESMC, ProLogium, ITRI, ASML, Micron, A*STAR IMRE, Applied Materials, Forschungszentrum Jülich, MEET Münster, Infineon, PowerCo, BASF, Bosch, Nyobolt, Ilika, Faraday Institution, Pragmatic, Li-S Energy, CSIRO, ANFF, Diraq, or other verified battery/semiconductor employers in the target countries).
2. Prefer real job posting pages or official company career portal pages found in search results. Never fabricate broken fake job IDs.
3. For each role, map specific concrete evidence from Elango's resume (such as Li2S activation barrier, NSRRC XAS/TXM, operando Raman/XRD, EIS/GITT/calorimetry, TW-DE LiBEST3 with Prof. Martin Winter, Python ML screening, or pouch/KP solid-state cells).
4. Return ONLY a valid JSON array (no prose before or after) where every item has this exact shape:
[
  {
    "title": "Exact Job Title",
    "company": "Organization Name",
    "city": "City",
    "country": "Taiwan | Singapore | Germany | United Kingdom | Australia",
    "industry": "Battery | Semiconductor",
    "track": "Industry R&D | Failure Analysis & Metrology | National Lab & Postdoc",
    "postedLabel": "e.g. Live scan · Dec 2026 or exact date found",
    "fitScore": 92,
    "summary": "2 crisp sentences explaining the actual role scope and why it is relevant right now.",
    "matchedSkills": ["Skill 1", "Skill 2", "Skill 3", "Skill 4"],
    "resumeEvidence": [
      "Concrete link #1 to Elango's resume",
      "Concrete link #2 to Elango's resume"
    ],
    "applyUrl": "https://verified-job-or-careers-url"
  }
]`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are an executive technical career intelligence engine for battery electrochemistry and semiconductor materials characterization Ph.D. scientists. Always use Google Search to verify live roles and official career links. Return strictly valid JSON array only.',
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const rawText = interaction.output_text ?? '';
      const citations = extractCitationsFromSteps(interaction.steps);

      let parsedArray: unknown[] = [];
      try {
        const parsed = extractJsonBlock(rawText);
        if (Array.isArray(parsed)) {
          parsedArray = parsed;
        } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { jobs?: unknown[] }).jobs)) {
          parsedArray = (parsed as { jobs: unknown[] }).jobs;
        }
      } catch (parseErr) {
        console.error('Failed to parse Gemini live search JSON:', parseErr);
        return res.status(502).json({
          error: 'Live search returned an unexpected format. Please retry the scan.',
          citations,
        });
      }

      const nowIso = new Date().toISOString();
      const jobs: JobMatch[] = parsedArray
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .slice(0, 10)
        .map((item, idx) => {
          const title = String(item.title || 'Materials & Electrochemistry R&D Role').trim();
          const company = String(item.company || 'Technology Employer').trim();
          const city = String(item.city || '').trim() || fallbackCountry;
          const country = normalizeCountry(item.country, fallbackCountry);
          const industry = normalizeIndustry(item.industry, fallbackIndustry);
          const track = normalizeTrack(item.track);
          const scoreRaw = Number(item.fitScore);
          const fitScore = Number.isFinite(scoreRaw)
            ? Math.max(72, Math.min(99, Math.round(scoreRaw)))
            : 88;
          const secondarySearchUrl = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(
            `${company} ${title}`
          )}&location=${encodeURIComponent(country)}&f_TPR=r2592000`;

          const candidateUrl = isSafeHttpUrl(item.applyUrl)
            ? item.applyUrl
            : citations[idx]?.url || secondarySearchUrl;

          const matchedSkills = Array.isArray(item.matchedSkills)
            ? item.matchedSkills.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
            : ['Operando Diagnostics', 'Material Characterization'];

          const resumeEvidence = Array.isArray(item.resumeEvidence)
            ? item.resumeEvidence.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
            : ['Directly leverages your Ph.D. operando imaging/spectroscopy and electrochemistry background.'];

          return {
            id: `live-${Date.now()}-${idx}-${company.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12)}`,
            title,
            company,
            city,
            country,
            industry,
            track,
            postedLabel: String(item.postedLabel || 'Live web scan · Recent').trim(),
            fitScore,
            summary: String(
              item.summary || 'Active technical opening aligned with your Ph.D. battery and characterization profile.'
            ).trim(),
            matchedSkills,
            resumeEvidence,
            applyUrl: candidateUrl,
            secondarySearchUrl,
            sourceType: 'live-search',
            citations: citations.slice(0, 6),
            discoveredAt: nowIso,
          };
        });

      return res.json({
        jobs,
        citations,
        scannedAt: nowIso,
      });
    } catch (err: unknown) {
      console.error('Error in /api/jobs/search:', err);
      const message =
        err instanceof Error ? err.message : 'Unable to complete live job search right now.';
      return res.status(500).json({ error: message });
    }
  });

  // Tailored application pitch & resume bullet selector
  app.post('/api/jobs/pitch', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const job = req.body?.job as Partial<JobMatch> | undefined;
      if (!job || !job.title || !job.company) {
        return res.status(400).json({ error: 'Missing job title or company.' });
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Write a sharp, high-signal application pitch for Elango Balaji T applying to:
Role: ${job.title}
Company: ${job.company}
Location: ${job.city || ''}, ${job.country || ''}
Industry: ${job.industry || ''}
Role Summary: ${job.summary || ''}

Candidate Resume:
${RESUME_SUMMARY_FOR_AI}`,
        system_instruction:
          'You are a technical hiring advisor for Ph.D. battery and semiconductor scientists. Be concrete, zero fluff, cite real metrics and techniques from the resume.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              hook: {
                type: 'string',
                description:
                  'A crisp 3-sentence recruiter/hiring-manager outreach note or cover-letter opening tailored to this exact role.',
              },
              keyBullets: {
                type: 'array',
                items: { type: 'string' },
                description:
                  'Exactly 3 high-impact resume bullet points reframed for this specific role.',
              },
              interviewAngle: {
                type: 'string',
                description:
                  'One concise paragraph advising the strongest technical story to highlight in the first technical screen.',
              },
            },
            required: ['hook', 'keyBullets', 'interviewAngle'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      return res.json(parsed);
    } catch (err: unknown) {
      console.error('Error in /api/jobs/pitch:', err);
      const message =
        err instanceof Error ? err.message : 'Unable to generate tailored pitch.';
      return res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ElectroMatch server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer();
