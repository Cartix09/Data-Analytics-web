/**
 * Shared content types. Both locales (content/data/en.ts, content/data/az.ts)
 * and the database mappers (lib/content-merge.ts) produce these shapes, so pages never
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

export type ServiceIcon = "chart" | "gear" | "search" | "team" | "finance" | "supply";

export interface Service {
  slug: string;
  title: string;
  summary: string;
  /** Business problems the service addresses, in the client's words. */
  problems: string[];
  outcomes: string[];
  deliverables: string[];
  /** Also selects the small "what you get" illustration. */
  icon: ServiceIcon;
}

export interface EngagementModel {
  title: string;
  body: string;
  bestFor?: string;
}

/** Department view in the "solutions by business function" explorer. */
export type BusinessFunctionKey = "executive" | "finance" | "sales" | "supply" | "operations" | "bi" | "training";

export interface BusinessFunction {
  key: BusinessFunctionKey;
  label: string;
  /** The question this team needs answered. */
  question: string;
  challenges: string[];
  solutions: string[];
  deliverables: string[];
  /** Service slugs to link to. */
  services: string[];
}

export interface ProblemItem {
  title: string;
  body: string;
}

export interface CmsImage {
  url: string;
  alt: string;
  width?: number;
  height?: number;
}

/** Only approved case studies are ever published. Empty until Alish adds real ones. */
export interface CaseStudy {
  slug: string;
  kind: "consulting" | "training";
  title: string;
  /** Client name only when the client approved being named; empty for anonymised work. */
  client: string;
  /** Industry, e.g. "FMCG distribution". */
  sector: string;
  /** Business problem. */
  challenge: string;
  /** How reporting worked before the project. */
  before: string;
  /** Implemented solution. */
  approach: string;
  technologies: string[];
  deliverables: string[];
  /** Verified outcomes: empty unless the client confirmed them. */
  result: string;
  images: CmsImage[];
}

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  company: string;
}

export interface TrainingContent {
  benefits: ProblemItem[];
  topics: ProblemItem[];
  formats: ProblemItem[];
  steps: MethodStep[];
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
  /** Professional photo from the CMS; the initials card shows until one is added. */
  photo?: CmsImage;
  bioParagraphs: string[];
  credentials: string[];
  /** Certifications and degrees, as Alish wants them listed. Empty until provided. */
  qualifications: string[];
  /** Roles Alish lists in the admin panel; the section is hidden while empty. */
  experience?: { role: string; organisation: string; period: string; summary: string }[];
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
  problems: ProblemItem[];
  functions: BusinessFunction[];
  engagementModels: EngagementModel[];
  stacks: string[];
  method: MethodStep[];
  training: TrainingContent;
  caseStudies: CaseStudy[];
  testimonials: Testimonial[];
  founder: Founder;
  faq: { home: QA[]; consulting: QA[]; training: QA[] };
  resources: { categories: ResourceCategory[]; posts: ResourcePost[] };
  studentHub: StudentHubContent;
}
