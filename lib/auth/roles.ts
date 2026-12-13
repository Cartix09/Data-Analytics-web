/**
 * Roles and permissions. Shared by the server (enforcement) and the admin
 * navigation (which only hides what the server would refuse anyway).
 */
export const ROLES = ["owner", "admin", "editor", "instructor", "student"] as const;
export type Role = (typeof ROLES)[number];
export const STAFF_ROLES: Role[] = ["owner", "admin", "editor", "instructor"];
export const isStaff = (role: string): role is Exclude<Role, "student"> => (STAFF_ROLES as string[]).includes(role);

export type Permission =
  | "overview.view"
  | "content.edit"
  | "content.publish"
  | "media.manage"
  | "courses.view"
  | "courses.create"
  | "courses.edit"
  | "courses.publish"
  | "students.view"
  | "students.manage"
  | "access.manage"
  | "payments.view"
  | "payments.manage"
  | "enquiries.view"
  | "enquiries.manage"
  | "enquiries.export"
  | "team.manage"
  | "audit.view"
  | "data.export"
  | "data.delete";

const EVERYTHING: Permission[] = [
  "overview.view", "content.edit", "content.publish", "media.manage",
  "courses.view", "courses.create", "courses.edit", "courses.publish",
  "students.view", "students.manage", "access.manage", "payments.view", "payments.manage",
  "enquiries.view", "enquiries.manage", "enquiries.export",
  "team.manage", "audit.view", "data.export", "data.delete",
];

/**
 * Instructors hold course permissions only for courses assigned to them
 * (checked per course on the server); students hold none.
 */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: EVERYTHING,
  admin: EVERYTHING,
  editor: ["overview.view", "content.edit", "content.publish", "media.manage"],
  instructor: ["overview.view", "courses.view", "courses.edit", "students.view", "access.manage", "media.manage"],
  student: [],
};

export function can(role: string, permission: Permission): boolean {
  return (ROLE_PERMISSIONS[role as Role] ?? []).includes(permission);
}

/** Owners may manage everyone; administrators may manage everyone except owners. */
export function canManageRole(actor: string, target: string): boolean {
  if (actor === "owner") return true;
  if (actor === "admin") return target !== "owner";
  return false;
}

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  admin: "Administrator",
  editor: "Content editor",
  instructor: "Instructor",
  student: "Student",
};
