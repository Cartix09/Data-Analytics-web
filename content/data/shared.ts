/**
 * Locale-independent links. Real URLs are edited in the admin panel
 * (Contact details and links, Student hub links). These values are the fallback.
 */
export const LINKS = {
  founderLinkedin: "https://www.linkedin.com/in/alishniftaliyev/",
  linkedin: "https://www.linkedin.com/in/alishniftaliyev/",
  youtube: "https://www.youtube.com/@AlishNiftaliyev",
  instagram: "https://instagram.com/alishniftaliyev",
} as const;

/** "#" means "not set yet"; the UI shows a pending state instead of a dead link. */
export const STUDENT_HUB_LINKS = {
  googleClassroomUrl: "#",
  teams: ["#", "#", "#"],
  materials: ["#", "#", "#"],
} as const;

export function isRealUrl(url: string | undefined | null): url is string {
  return !!url && url !== "#" && /^(https?:|mailto:)/.test(url);
}
