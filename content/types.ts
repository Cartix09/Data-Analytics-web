/**
 * Shared content types. Both locales (content/data/en.ts, content/data/az.ts)
 * and the Sanity mappers (lib/content.ts) produce these shapes, so pages never
 * need to know where the content came from.
 */

export type Locale = "en" | "az";

export type CourseLevel = "Beginner" | "Intermediate" | "Advanced";
export type CourseFormat = "Cohort" | "Self-paced" | "Hybrid";
export type CourseAudience = "B2C" | "B2B" | "Both";

export interface CurriculumWeek {
  week: number;
  title: string;
  goals: string[];
  deliverable: string;
}

export interface QA {
  q: string;
  a: string;
}

export interface Course {
  slug: string;
  title: string;
  eyebrow: string;
  outcome: string;
  level: CourseLevel;
  format: CourseFormat;
  audience: CourseAudience;
  durationLabel: string;
  topics: string[];
  heroH1: string;
  heroSubhead: string;
  outcomes: string[];
  audienceFor: string[];
  audienceNotFor: string[];
  curriculum: CurriculumWeek[];
  capstone: string;
  cadence: string[];
  prerequisites: string[];
  tools: string[];
  pricingNote: string;
  differentiators: { title: string; body: string }[];
  faq: QA[];
  published: boolean;
  /** true = taking applications; false = waitlist only. */
  available: boolean;
  featured?: boolean;
  order?: number;
}

export type ServiceIcon = "chart" | "gear" | "search" | "team";

export interface Service {
  slug: string;
  title: string;
  summary: string;
  outcomes: string[];
  deliverables: string[];
  icon: ServiceIcon;
}

export interface EngagementModel {
  title: string;
  body: string;
}

export interface MethodStep {
  number: string;
  title: string;
  body: string;
}

export interface Founder {
  name: string;
  shortRole: string;
  linkedin: string;
  bioParagraphs: string[];
  credentials: string[];
  beliefs: { title: string; body: string }[];
  quote: string;
}

export interface ResourceCategory {
  slug: string;
  label: string;
  description: string;
}

export interface ResourcePost {
  title: string;
  category: string; // ResourceCategory.slug
  description: string;
  status: "published" | "coming-soon";
  href?: string;
}

export interface TeamsSession {
  day: string;
  label: string;
  url: string;
}

export interface HubMaterial {
  title: string;
  description: string;
  url: string;
  tag?: string;
}

export interface StudentHubContent {
  googleClassroomUrl: string;
  teamsSessions: TeamsSession[];
  availabilitySlots: string[];
  materials: HubMaterial[];
}

export interface ContentBundle {
  courses: Course[];
  services: Service[];
  engagementModels: EngagementModel[];
  stacks: string[];
  method: MethodStep[];
  founder: Founder;
  faq: { home: QA[]; consulting: QA[] };
  resources: { categories: ResourceCategory[]; posts: ResourcePost[] };
  studentHub: StudentHubContent;
}
