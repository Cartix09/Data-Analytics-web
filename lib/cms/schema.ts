/**
 * Website content model. Each section is one editable unit with a draft and
 * a published version (table content_entries). The field definitions drive
 * the admin forms, validation before publishing and translation
 * completeness, and the stored shape matches what lib/content-merge.ts maps
 * onto the existing page components, so the public design is unchanged.
 *
 * Value shapes:
 *   text (localized)   { en: string, az: string }
 *   text (plain)       string
 *   list               { en: string[], az: string[] }   one item per line
 *   tags               string[]
 *   toggle             boolean
 *   number             number, or null when empty
 *   date               'YYYY-MM-DD', or "" when empty
 *   select/url/email   string
 *   image              media id (string)
 *   images             media id[]
 *   group              { ...fields }
 *   items              [{ _key, _hidden?, ...fields }]
 */

import { WA_DEFAULTS, WHATSAPP_DEFAULT } from "@/lib/whatsapp";
import { BOOTCAMP_SECTIONS } from "./bootcamp-schema";

const WA_HELP = Object.fromEntries(Object.entries(WA_DEFAULTS).map(([k, v]) => [k, v.en])) as Record<keyof typeof WA_DEFAULTS, string>;
const WHATSAPP_DEFAULT_LABEL = WHATSAPP_DEFAULT;

export type Field =
  | {
      kind: "text";
      name: string;
      label: string;
      help?: string;
      localized?: boolean;
      multiline?: boolean;
      required?: boolean;
      max?: number;
      /** Placeholders the text may contain, such as "{date}"; any other {word} is refused. */
      placeholders?: string[];
      /** The placeholders must all be kept (the page needs them). */
      keepPlaceholders?: boolean;
    }
  | { kind: "number"; name: string; label: string; help?: string; required?: boolean; min?: number; max?: number; integer?: boolean; suffix?: string }
  | { kind: "date"; name: string; label: string; help?: string; required?: boolean }
  | { kind: "list"; name: string; label: string; help?: string }
  | { kind: "tags"; name: string; label: string; help?: string }
  | { kind: "toggle"; name: string; label: string; help?: string }
  | { kind: "select"; name: string; label: string; help?: string; options: { value: string; label: string }[]; required?: boolean; /** Stored as a number (the option values are digits). */ numeric?: boolean; /** Value of a new item. */ initial?: string }
  | { kind: "multiselect"; name: string; label: string; help?: string; source: "services" }
  | { kind: "url"; name: string; label: string; help?: string; placeholder?: string; hosts?: string[]; hostsMessage?: string }
  | { kind: "phone"; name: string; label: string; help?: string; placeholder?: string }
  | { kind: "email"; name: string; label: string; help?: string }
  | { kind: "image"; name: string; label: string; help?: string }
  | { kind: "images"; name: string; label: string; help?: string }
  | { kind: "group"; name: string; label: string; help?: string; fields: Field[] }
  | { kind: "items"; name: string; label: string; help?: string; itemLabel: string; titleField: string; fields: Field[]; hideable?: boolean };

export interface SectionDef {
  key: string;
  title: string;
  group: SectionGroup;
  description: string;
  /** Where the section appears, for preview. */
  path: string;
  fields: Field[];
  /**
   * Published in both languages as a whole: a text filled in one language
   * and empty in the other blocks publishing (instead of falling back).
   */
  bilingual?: boolean;
}

export type SectionGroup = "Pages" | "Consulting" | "Corporate training" | "Portfolio" | "About" | "Resources" | "Contact and links" | "Bootcamp campaign";

const hero = (help: string): Field => ({
  kind: "group",
  name: "hero",
  label: "Page header",
  help,
  fields: [
    { kind: "text", name: "eyebrow", label: "Small label above the headline", max: 80 },
    { kind: "text", name: "title", label: "Headline", required: true, max: 140 },
    { kind: "text", name: "subtitle", label: "Introduction", multiline: true, max: 400 },
  ],
});

const titled = (name: string, label: string, itemLabel: string, help?: string): Field => ({
  kind: "items",
  name,
  label,
  help,
  itemLabel,
  titleField: "title",
  hideable: true,
  fields: [
    { kind: "text", name: "title", label: "Title", required: true, max: 120 },
    { kind: "text", name: "body", label: "Text", multiline: true, required: true, max: 600 },
  ],
});

const faq = (key: string, title: string, path: string): SectionDef => ({
  key,
  title,
  group: key === "faqTraining" ? "Corporate training" : key === "faqConsulting" ? "Consulting" : "Pages",
  description: "Questions and answers, in the order shown.",
  path,
  fields: [
    {
      kind: "items",
      name: "items",
      label: "Questions",
      itemLabel: "Question",
      titleField: "q",
      hideable: true,
      fields: [
        { kind: "text", name: "q", label: "Question", required: true, max: 200 },
        { kind: "text", name: "a", label: "Answer", multiline: true, required: true, max: 1200 },
      ],
    },
  ],
});

export const ICON_OPTIONS = [
  { value: "chart", label: "Chart" },
  { value: "gear", label: "Automation (gear)" },
  { value: "finance", label: "Finance" },
  { value: "supply", label: "Supply chain" },
  { value: "search", label: "Advisory (search)" },
  { value: "team", label: "Team" },
];

export const DEPARTMENT_OPTIONS = [
  { value: "executive", label: "Executive management" },
  { value: "finance", label: "Finance" },
  { value: "sales", label: "Sales and commercial" },
  { value: "supply", label: "Supply chain" },
  { value: "operations", label: "Operations" },
  { value: "bi", label: "Business intelligence" },
  { value: "training", label: "Corporate training" },
];

export const SECTIONS: SectionDef[] = [
  {
    key: "home",
    title: "Homepage header",
    group: "Pages",
    description: "The first screen of the homepage.",
    path: "/",
    fields: [
      { kind: "text", name: "eyebrow", label: "Small label above the headline", max: 80 },
      { kind: "text", name: "h1", label: "Headline", required: true, max: 140 },
      { kind: "text", name: "subhead", label: "Introduction", multiline: true, required: true, max: 400 },
      { kind: "text", name: "microTrust", label: "Trust line under the buttons", max: 160 },
    ],
  },
  faq("faqHome", "Homepage FAQ", "/"),
  {
    key: "consulting",
    title: "Consulting page",
    group: "Consulting",
    description: "Header, the problems we solve (also on the homepage) and the engagement models.",
    path: "/consulting",
    fields: [
      hero("Leave a language empty to keep the current text."),
      titled("problems", "Problems we solve", "Problem", "Shown on the homepage and the consulting page."),
      {
        kind: "items",
        name: "engagementModels",
        label: "Engagement models",
        itemLabel: "Model",
        titleField: "title",
        hideable: true,
        fields: [
          { kind: "text", name: "title", label: "Title", required: true, max: 80 },
          { kind: "text", name: "body", label: "Text", multiline: true, required: true, max: 500 },
          { kind: "text", name: "bestFor", label: "Best for", max: 160 },
        ],
      },
    ],
  },
  {
    key: "services",
    title: "Consulting services",
    group: "Consulting",
    description: "The services on the consulting page and the homepage, in order.",
    path: "/consulting#services",
    fields: [
      {
        kind: "items",
        name: "items",
        label: "Services",
        itemLabel: "Service",
        titleField: "title",
        hideable: true,
        fields: [
          { kind: "text", name: "title", label: "Service name", required: true, max: 80 },
          { kind: "text", name: "slug", label: "Short identifier", localized: false, required: true, max: 60, help: "Lowercase letters and hyphens. Used in links and by the department explorer; change with care." },
          { kind: "text", name: "summary", label: "Summary", multiline: true, required: true, max: 400 },
          { kind: "select", name: "icon", label: "Icon", options: ICON_OPTIONS },
          { kind: "list", name: "problems", label: "Typical situations", help: "One per line." },
          { kind: "list", name: "outcomes", label: "Business value", help: "One per line." },
          { kind: "list", name: "deliverables", label: "Deliverables", help: "One per line." },
        ],
      },
    ],
  },
  {
    key: "departments",
    title: "Solutions by department",
    group: "Consulting",
    description: "The department explorer on the consulting page. The illustrative dashboard follows the department.",
    path: "/consulting#solutions",
    fields: [
      {
        kind: "items",
        name: "items",
        label: "Departments",
        itemLabel: "Department",
        titleField: "label",
        hideable: true,
        fields: [
          { kind: "select", name: "key", label: "Department", options: DEPARTMENT_OPTIONS, required: true },
          { kind: "text", name: "label", label: "Tab label", required: true, max: 40 },
          { kind: "text", name: "question", label: "The question this team asks", required: true, max: 200 },
          { kind: "list", name: "challenges", label: "Typical challenges" },
          { kind: "list", name: "solutions", label: "What we deliver" },
          { kind: "list", name: "deliverables", label: "Example deliverables" },
          { kind: "multiselect", name: "services", label: "Related services", source: "services" },
        ],
      },
    ],
  },
  faq("faqConsulting", "Consulting FAQ", "/consulting"),
  {
    key: "training",
    title: "Corporate training page",
    group: "Corporate training",
    description: "Header, benefits, topics, formats and steps.",
    path: "/corporate-training",
    fields: [
      hero("Leave a language empty to keep the current text."),
      titled("benefits", "Why companies train", "Benefit"),
      titled("topics", "What teams learn", "Topic"),
      titled("formats", "Formats", "Format"),
      titled("steps", "How it works", "Step", "Shown in order and numbered automatically."),
    ],
  },
  faq("faqTraining", "Corporate training FAQ", "/corporate-training"),
  {
    key: "caseStudies",
    title: "Case studies",
    group: "Portfolio",
    description: "Client work. Only shown when approved for publication by the client.",
    path: "/consulting",
    fields: [
      {
        kind: "items",
        name: "items",
        label: "Case studies",
        itemLabel: "Case study",
        titleField: "title",
        fields: [
          { kind: "toggle", name: "approved", label: "Approved for publication", help: "Tick only when the client has confirmed in writing that this may be published." },
          { kind: "text", name: "title", label: "Project title", required: true, max: 140 },
          { kind: "text", name: "slug", label: "Short identifier", localized: false, required: true, max: 60 },
          { kind: "select", name: "kind", label: "Type", options: [{ value: "consulting", label: "Consulting project" }, { value: "training", label: "Training program" }] },
          { kind: "select", name: "disclosure", label: "How the client is named", options: [{ value: "anonymised", label: "Anonymised (industry only)" }, { value: "named", label: "Named (client approved their name)" }] },
          { kind: "text", name: "client", label: "Client name", localized: false, max: 100, help: "Only used when the case study is Named." },
          { kind: "text", name: "sector", label: "Industry", max: 80 },
          { kind: "text", name: "challenge", label: "Business challenge", multiline: true, required: true, max: 1200 },
          { kind: "text", name: "before", label: "Reporting before the project", multiline: true, max: 1200 },
          { kind: "text", name: "approach", label: "Implemented solution", multiline: true, max: 1200 },
          { kind: "tags", name: "technologies", label: "Technology" },
          { kind: "list", name: "deliverables", label: "Deliverables" },
          { kind: "text", name: "result", label: "Approved outcomes", multiline: true, max: 1200, help: "Only outcomes the client has confirmed." },
          { kind: "toggle", name: "resultConfirmed", label: "The client confirmed these outcomes" },
          { kind: "images", name: "images", label: "Dashboard screenshots", help: "Remove confidential data first. The first image is shown large." },
        ],
      },
    ],
  },
  {
    key: "testimonials",
    title: "Testimonials",
    group: "Portfolio",
    description: "Client quotes. Only shown when approved for publication.",
    path: "/consulting",
    fields: [
      {
        kind: "items",
        name: "items",
        label: "Testimonials",
        itemLabel: "Testimonial",
        titleField: "name",
        fields: [
          { kind: "toggle", name: "approved", label: "Approved for publication", help: "Only with the person's written permission." },
          { kind: "text", name: "quote", label: "Quote", multiline: true, required: true, max: 800 },
          { kind: "text", name: "name", label: "Name", localized: false, required: true, max: 80 },
          { kind: "text", name: "role", label: "Role", max: 80 },
          { kind: "text", name: "company", label: "Company", localized: false, max: 80 },
        ],
      },
    ],
  },
  {
    key: "founder",
    title: "About Alish",
    group: "About",
    description: "The founder profile on the About page and the consulting page.",
    path: "/about",
    fields: [
      { kind: "text", name: "name", label: "Name", localized: false, required: true, max: 80 },
      { kind: "text", name: "shortRole", label: "Role line", required: true, max: 160 },
      { kind: "url", name: "linkedin", label: "LinkedIn profile" },
      { kind: "image", name: "photo", label: "Professional photo", help: "A portrait works best. Until one is added, initials are shown." },
      {
        kind: "items",
        name: "bio",
        label: "Biography",
        itemLabel: "Paragraph",
        titleField: "text",
        fields: [{ kind: "text", name: "text", label: "Paragraph", multiline: true, required: true, max: 1500 }],
      },
      { kind: "list", name: "credentials", label: "Credentials", help: "One per line." },
      { kind: "list", name: "qualifications", label: "Professional qualifications", help: "Certifications and degrees, one per line." },
      {
        kind: "items",
        name: "experience",
        label: "Experience",
        help: "Roles shown on the About page, most recent first. The section appears once at least one role is added.",
        itemLabel: "Role",
        titleField: "role",
        hideable: true,
        fields: [
          { kind: "text", name: "role", label: "Role", required: true, max: 120 },
          { kind: "text", name: "organisation", label: "Organisation", localized: false, max: 120 },
          { kind: "text", name: "period", label: "Period", help: "For example 2019 to 2023, or Since 2021.", max: 60 },
          { kind: "text", name: "summary", label: "What the role involved", multiline: true, max: 600 },
        ],
      },
      titled("beliefs", "Principles", "Principle"),
      { kind: "text", name: "quote", label: "Quote", multiline: true, max: 400 },
    ],
  },
  {
    key: "resources",
    title: "Journal articles",
    group: "Resources",
    description: "The list on the Resources page.",
    path: "/resources",
    fields: [
      {
        kind: "items",
        name: "posts",
        label: "Articles",
        itemLabel: "Article",
        titleField: "title",
        hideable: true,
        fields: [
          { kind: "text", name: "title", label: "Title", required: true, max: 140 },
          {
            kind: "select",
            name: "category",
            label: "Category",
            options: [
              { value: "power-bi", label: "Power BI" },
              { value: "sql", label: "SQL" },
              { value: "python", label: "Python" },
              { value: "design", label: "Dashboard design" },
              { value: "automation", label: "Automation" },
              { value: "career", label: "Career" },
            ],
          },
          { kind: "text", name: "description", label: "Description", multiline: true, max: 400 },
          { kind: "select", name: "status", label: "Status", options: [{ value: "coming-soon", label: "Coming soon" }, { value: "published", label: "Published (link below)" }] },
          { kind: "url", name: "href", label: "Link to the article" },
        ],
      },
    ],
  },
  {
    key: "studentHub",
    title: "Student hub links",
    group: "Resources",
    description: "Classroom, live sessions and materials on the student hub page.",
    path: "/login",
    fields: [
      { kind: "url", name: "googleClassroomUrl", label: "Google Classroom link" },
      {
        kind: "items",
        name: "teamsSessions",
        label: "Live sessions",
        itemLabel: "Session",
        titleField: "day",
        fields: [
          { kind: "text", name: "day", label: "Day and time", required: true, max: 60 },
          { kind: "text", name: "label", label: "Label", max: 80 },
          { kind: "url", name: "url", label: "Teams link" },
        ],
      },
      { kind: "list", name: "availabilitySlots", label: "Availability options", help: "Shown in the student availability form." },
      {
        kind: "items",
        name: "materials",
        label: "Materials",
        itemLabel: "Material",
        titleField: "title",
        fields: [
          { kind: "text", name: "title", label: "Title", required: true, max: 100 },
          { kind: "text", name: "description", label: "Description", multiline: true, max: 300 },
          { kind: "url", name: "url", label: "Link" },
          { kind: "text", name: "tag", label: "Tag", max: 30 },
        ],
      },
    ],
  },
  {
    key: "settings",
    title: "Contact details and links",
    group: "Contact and links",
    description: "Public email, booking page and social links used across the site.",
    path: "/contact",
    fields: [
      { kind: "email", name: "email", label: "Public email address", help: "Only an address that receives mail. When empty, visitors are offered LinkedIn." },
      {
        kind: "url",
        name: "bookingUrl",
        label: "Google Calendar booking page",
        help: "The link of your appointment schedule's booking page (Google Calendar, Booking pages, Copy link). Booking buttons on the consulting, corporate training and contact pages open it in a new tab. When empty, visitors are offered WhatsApp and the enquiry form instead.",
        placeholder: "https://calendar.app.google/...",
        hosts: ["calendar.app.google", "calendar.google.com", "cal.com", "calendly.com"],
        hostsMessage: "Use the booking page link from Google Calendar (it starts with https://calendar.app.google/ or https://calendar.google.com/).",
      },
      { kind: "url", name: "founderLinkedin", label: "Alish's LinkedIn (direct contact)" },
      {
        kind: "group",
        name: "whatsapp",
        label: "WhatsApp",
        help: "Visitors can message you on WhatsApp from the contact, course, consulting and corporate training pages, the footer, the mobile menu and the student portal. The message is typed in for them; they still press Send themselves.",
        fields: [
          { kind: "phone", name: "number", label: "WhatsApp number", help: `International format with the country code. When empty, ${WHATSAPP_DEFAULT_LABEL} is used.`, placeholder: "+48 ..." },
          { kind: "toggle", name: "off", label: "Turn WhatsApp contact off", help: "Hides every WhatsApp button on the website and in the portal." },
          { kind: "toggle", name: "hideFloating", label: "Hide the small floating WhatsApp button", help: "The other WhatsApp buttons stay." },
          {
            kind: "group",
            name: "messages",
            label: "Pre-filled messages",
            help: "Leave a language empty to use the standard message shown under each field. {course} is replaced with the course name.",
            fields: [
              { kind: "text", name: "course", label: "Course pages", multiline: true, max: 400, help: `Standard: "${WA_HELP.course}"` },
              { kind: "text", name: "consulting", label: "Consulting", multiline: true, max: 400, help: `Standard: "${WA_HELP.consulting}"` },
              { kind: "text", name: "training", label: "Corporate training", multiline: true, max: 400, help: `Standard: "${WA_HELP.training}"` },
              { kind: "text", name: "general", label: "Other pages", multiline: true, max: 400, help: `Standard: "${WA_HELP.general}"` },
              { kind: "text", name: "portal", label: "Student portal", multiline: true, max: 400, help: `Standard: "${WA_HELP.portal}"` },
            ],
          },
        ],
      },
      {
        kind: "group",
        name: "applications",
        label: "Course applications",
        help: "Applications sent through the website are stored in Applications in this admin panel and, when email is set up, also emailed to you.",
        fields: [
          {
            kind: "select",
            name: "mode",
            label: "Application form on course pages",
            options: [
              { value: "builtin", label: "Built-in form (recommended): applications arrive in this admin panel" },
              { value: "google", label: "Link to a Google Form instead" },
            ],
          },
          {
            kind: "url",
            name: "googleFormUrl",
            label: "Google Form link (optional)",
            help: "Used when the option above is set to Google Form. Answers then stay in Google Forms and do not appear in Applications.",
            placeholder: "https://forms.gle/...",
            hosts: ["docs.google.com", "forms.gle"],
            hostsMessage: "Use the link from Google Forms (Send, link icon). It starts with https://forms.gle/ or https://docs.google.com/forms/.",
          },
        ],
      },
      {
        kind: "group",
        name: "social",
        label: "Social links (footer)",
        fields: [
          { kind: "url", name: "linkedin", label: "LinkedIn" },
          { kind: "url", name: "youtube", label: "YouTube" },
          { kind: "url", name: "instagram", label: "Instagram" },
        ],
      },
    ],
  },
];

/** Website sections and the bootcamp campaign's sections (edited under Bootcamp in the admin panel). */
export const sectionByKey = (key: string) => SECTIONS.find((s) => s.key === key) ?? BOOTCAMP_SECTIONS.find((s) => s.key === key);

/** The special section holding edits to interface text (buttons, titles, SEO, footer). */
export const UI_TEXT_KEY = "ui";
