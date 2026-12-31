import type { Permission } from "@/lib/auth/roles";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  permission: Permission;
  /** Also active on these path prefixes. */
  match?: string[];
}

export const NAV: { group: string; items: NavItem[] }[] = [
  { group: "", items: [{ href: "/admin", label: "Overview", icon: "home", permission: "overview.view" }] },
  {
    group: "Website",
    items: [
      { href: "/admin/website", label: "Website content", icon: "layout", permission: "content.edit" },
      { href: "/admin/website/services", label: "Consulting services", icon: "briefcase", permission: "content.edit" },
      { href: "/admin/website/training", label: "Corporate training", icon: "presentation", permission: "content.edit" },
      { href: "/admin/translations", label: "Translations", icon: "languages", permission: "content.edit" },
      { href: "/admin/media", label: "Media library", icon: "image", permission: "media.manage" },
    ],
  },
  {
    group: "Campaigns",
    items: [{ href: "/admin/bootcamp", label: "Bootcamp 2027", icon: "megaphone", permission: "content.edit" }],
  },
  {
    group: "Business",
    items: [
      { href: "/admin/enquiries", label: "Enquiries", icon: "inbox", permission: "enquiries.view" },
      { href: "/admin/applications", label: "Course applications", icon: "clipboard", permission: "enquiries.view" },
    ],
  },
  {
    group: "Learning",
    items: [
      { href: "/admin/courses", label: "Courses", icon: "book", permission: "courses.view" },
      { href: "/admin/students", label: "Students", icon: "users", permission: "students.view" },
      { href: "/admin/access", label: "Enrollments and access", icon: "key", permission: "access.manage" },
      { href: "/admin/drive", label: "Video sharing", icon: "folder", permission: "students.manage" },
      { href: "/admin/payments", label: "Payments", icon: "wallet", permission: "payments.view" },
    ],
  },
  {
    group: "Administration",
    items: [
      { href: "/admin/team", label: "Team", icon: "shield", permission: "team.manage" },
      { href: "/admin/activity", label: "Activity log", icon: "history", permission: "audit.view" },
      { href: "/admin/settings", label: "Settings and status", icon: "settings", permission: "data.export" },
    ],
  },
];
