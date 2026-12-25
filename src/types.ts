export type TargetCountry =
  | 'Taiwan'
  | 'Singapore'
  | 'Germany'
  | 'United Kingdom'
  | 'Australia';

export type TargetIndustry = 'Battery' | 'Semiconductor';

export type RoleTrack =
  | 'Industry R&D'
  | 'Failure Analysis & Metrology'
  | 'National Lab & Postdoc';

export type JobStatus = 'new' | 'saved' | 'applied' | 'dismissed';

export interface GroundingCitation {
  url: string;
  title?: string;
}

export interface JobMatch {
  id: string;
  title: string;
  company: string;
  city: string;
  country: TargetCountry;
  industry: TargetIndustry;
  track: RoleTrack;
  postedLabel: string;
  fitScore: number;
  summary: string;
  matchedSkills: string[];
  resumeEvidence: string[];
  applyUrl: string;
  secondarySearchUrl: string;
  sourceType: 'live-search' | 'verified-portal';
  citations?: GroundingCitation[];
  discoveredAt?: string;
}

export interface TailoredPitch {
  hook: string;
  keyBullets: string[];
  interviewAngle: string;
}

export interface ResumeProfile {
  fullName: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  portfolioUrl: string;
  pdfPath: string;
  education: Array<{
    degree: string;
    institution: string;
    period: string;
    detail: string;
  }>;
  metrics: Array<{
    label: string;
    value: string;
    detail: string;
  }>;
  skillGroups: Array<{
    category: string;
    items: string[];
  }>;
  highlights: string[];
  publications: Array<{
    title: string;
    venue: string;
    year: string;
    role: string;
  }>;
  grants: string[];
}
