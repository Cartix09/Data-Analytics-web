export type LessonType = "video" | "reading" | "worksheet" | "quiz" | "project";
type L = { en?: string; az?: string };

export interface RawLesson {
  slug: string;
  title: L;
  type?: LessonType;
  videoUrl?: string;
  description?: L;
  minutes?: number;
  materials?: { title: L; url: string }[];
}
export interface RawModule {
  slug: string;
  title: L;
  summary?: L;
  lessons?: RawLesson[];
}
export interface RawPortalCourse {
  slug: string;
  title: L;
  summary?: L;
  modules?: RawModule[];
}
export interface Enrollment {
  email: string;
  name?: string;
  courseSlug: string;
  modules?: string[];
  status?: "active" | "paused" | "revoked";
  accessStart?: string;
  accessEnd?: string;
}

/* Localized, access-resolved shapes the pages render. */
export interface Lesson {
  slug: string;
  title: string;
  type: LessonType;
  description?: string;
  minutes?: number;
  /** Present only when the student may open the lesson. */
  videoUrl?: string;
  materials: { title: string; url: string }[];
}
export interface Module {
  slug: string;
  title: string;
  summary?: string;
  unlocked: boolean;
  lessons: Lesson[];
}
export interface PortalCourse {
  slug: string;
  title: string;
  summary?: string;
  accessEnd?: string;
  modules: Module[];
}
