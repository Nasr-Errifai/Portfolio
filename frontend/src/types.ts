export interface Language { name: string; level: string }

export type SectionKey =
  | 'about' | 'projects' | 'hirelink' | 'skills'
  | 'education' | 'certificates' | 'contact';

export interface Profile {
  name: string; role: string; school: string; location: string;
  headline: string; about: string; availability: string; internship_length: string;
  email: string; linkedin: string; github: string; website: string;
  photo: string; cv: string; services: string[]; languages: Language[];
  sections?: Partial<Record<SectionKey, boolean>>;
}

export interface Project {
  id: number; slug: string; title: string; featured: boolean;
  visible?: boolean; sort_order?: number;
  problem: string; description: string; tags: string[];
  github: string; live: string; execute: string;
}

export interface Certificate {
  id: number; title: string; issuer: string; topic: string; verify_url: string; image_url?: string; credential_id?: string;
  visible?: boolean; sort_order?: number;
}

export interface SkillGroup { category: string; items: string[] }

export interface Education {
  id: number; period: string; title: string; school: string; description: string;
}

export interface Content {
  profile: Profile; projects: Project[]; certificates: Certificate[];
  skills: SkillGroup[]; education: Education[];
}

export interface ContactMessage {
  id: number; name: string; email: string; subject: string;
  message: string; read?: boolean; created_at?: string;
}

export interface DayStat { date: string; visits: number; unique_visitors: number }
export interface NamedStat { name: string; visits: number }
export interface RecentVisit {
  created_at: string; path: string; referrer: string;
  device: string; browser: string;
}

export interface AnalyticsStats {
  total_visits: number;
  unique_visitors: number;
  visits_today: number;
  visits_last_7_days: number;
  visits_last_30_days: number;
  per_day: DayStat[];
  top_pages: NamedStat[];
  top_referrers: NamedStat[];
  devices: NamedStat[];
  recent_visits: RecentVisit[];
  generated_at: string;
}

export interface Health { status: string; storage: string; version?: string }
