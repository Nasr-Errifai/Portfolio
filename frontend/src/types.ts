export interface Language { name: string; level: string }

export interface Profile {
  name: string; role: string; school: string; location: string;
  headline: string; about: string; availability: string; internship_length: string;
  email: string; linkedin: string; github: string; website: string;
  photo: string; cv: string; services: string[]; languages: Language[];
}

export interface Project {
  id: number; slug: string; title: string; featured: boolean;
  problem: string; description: string; tags: string[];
  github: string; live: string; execute: string;
}

export interface Certificate {
  id: number; title: string; issuer: string; topic: string; verify_url: string;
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
  message: string; created_at?: string;
}
