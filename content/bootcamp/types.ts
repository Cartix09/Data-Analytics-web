/**
 * Data Analytics Bootcamp campaign (/bootcamp): the shape of its settings and
 * copy. Settings are the offer and its rules; copy is every visible word, one
 * object per language. The page renders only what these objects contain.
 */

export type BcLocale = "az" | "en";

/**
 * draft:  not public. Production answers 404 unless BOOTCAMP_PREVIEW=1 is set
 *         (development always shows it), with a preview banner and noindex.
 * live:   public and indexable.
 * closed: public, registration closed; visitors can still message.
 */
export type CampaignStatus = "draft" | "live" | "closed";

/** What a visitor asks for. Every call to action opens the sheet with one. */
export type Intent = "join" | "free" | "modules";

export interface BootcampSettings {
  status: CampaignStatus;
  /** First and last day of the campaign, YYYY-MM-DD in Baku time. Both optional. */
  startsOn?: string;
  endsOn?: string;
  currency: string;
  /** The normal price of the digital bootcamp. */
  regularPrice: number;
  /** The early registration offer. It ends on endsOn or when the seats are taken, whichever comes first. */
  early: { enabled: boolean; price: number; endsOn?: string; seats?: number };
  /** The bonus for early registrations (the wording is in the copy). Shown only while the early offer runs. */
  bonusEnabled: boolean;
  /**
   * Places shown on the page. Only real, confirmed enrolments: `taken` is
   * maintained by hand by an authorised person. With show false, no count
   * appears anywhere.
   */
  availability: {
    show: boolean;
    taken: number;
    /** Where `taken` comes from in the admin panel: paid enrolments (counted) or a number entered by hand. */
    source?: "enrolments" | "manual";
  };
  contacts: {
    /** Digits only, as wa.me expects them. */
    whatsappDigits: string;
    /** Opens a direct message thread with the account. */
    instagramDm: string;
    instagramProfile: string;
    instagramHandle: string;
  };
  /** Add the visitor's campaign source (utm_source/utm_medium) as a last line of the pre-filled message. */
  tagMessagesWithSource: boolean;
  /** The course this campaign sells, for applications in the admin panel. */
  courseSlug: string;
}

export interface BootcampModule {
  n: number;
  /** The course module it is (admin platform), for applications and access. */
  id?: string;
  title: string;
  /** As shown: "5+ saat", "31 qısa video". */
  length: string;
  /** Approximate video hours, for the programme map. Absent when not stated. */
  hours?: number;
  text: string;
  project: string;
  free?: boolean;
}

export type ProjectVisual = "excel" | "stats" | "sql" | "sales" | "hr" | "python";

export interface BootcampProject {
  tool: string;
  title: string;
  text: string;
  visual: ProjectVisual;
}

/** Only real, approved testimonials, written by the person (never invented). */
export interface BootcampTestimonial {
  quote: string;
  name: string;
  role?: string;
  /** Which language version shows it; "all" shows it on both. */
  locale: BcLocale | "all";
  /** Optional photo, published with the person's permission. */
  photo?: { url: string; width?: number; height?: number };
}

/** The instructor's name, photo and profile link (editable in the admin panel). */
export interface BootcampProfile {
  name: string;
  photo?: { url: string; width?: number; height?: number; alt: string };
  linkedinUrl: string;
}

interface QA {
  q: string;
  a: string;
}

export interface BootcampCopy {
  meta: { title: string; description: string; courseName: string; ogLocale: string; htmlLang: string };
  header: { home: string; cta: string; switchTo: string; switchLabel: string };
  preview: { banner: string };
  hero: { kicker: string; quote: string; question: string; lead: string; year: string; ctaJoin: string; ctaFree: string; trust: string };
  board: {
    question: string;
    optCharts: string;
    optQuestions: string;
    chartsStrong: string;
    chartsText: string;
    steps: QA[];
    answerStrong: string;
    answerText: string;
    note: string;
    replay: string;
    lastYear: string;
    thisYear: string;
    store: string;
    chartsLabel: string;
    chartLabel: string;
  };
  checklist: { title: string; lead: string; items: string[]; few: string; many: string; counter: string };
  reframe: { title: string; text: string };
  myths: { title: string; items: QA[] };
  quiz: {
    title: string;
    lead: string;
    of: string;
    questions: { q: string; options: string[]; correct: number; why: string }[];
    right: string;
    wrong: string;
    next: string;
    seeResult: string;
    result: string;
    score: string;
    titles: { all: string; two: string; low: string };
    texts: { all: string; rest: string };
    restart: string;
    ctaJoin: string;
    ctaFree: string;
  };
  programme: {
    title: string;
    lead: string;
    free: string;
    projectLabel: string;
    modules: BootcampModule[];
    mapTitle: string;
    mapNote: string;
    hours: string;
    facts: { value: string; label: string }[];
    packageText: string;
    packageCta: string;
  };
  projects: { title: string; lead: string; note: string; items: BootcampProject[] };
  support: { title: string; lead: string; items: { b: string; t: string }[]; card: { title: string; code: string; whyTitle: string; why: string; fixTitle: string; fix: string } };
  fit: { title: string; yesTitle: string; yes: string[]; noTitle: string; no: string[] };
  instructor: { title: string; paragraphs: string[]; credentialsTitle: string; credentials: string[]; linkedin: string };
  testimonials: { title: string; placeholder: string };
  pricing: {
    title: string;
    includes: { b: string; t: string; bonus?: boolean }[];
    earlyLabel: string;
    regularLabel: string;
    priceLabel: string;
    oneTime: string;
    earlyNote: string;
    fullNote: string;
    until: string;
    /** Before startsOn: when registration opens. {date} */
    opens: string;
    seatsLeft: string;
    cta: string;
    release: string;
    packages: string;
    packagesCta: string;
    closedTitle: string;
    closedText: string;
    closedCta: string;
  };
  /** bonus: a sentence added to the answer only while the early bonus is offered. */
  faq: { title: string; items: (QA & { bonus?: string })[] };
  final: { title: string; text: string; cta: string; psLabel: string; ps: string; psCta: string };
  footer: { line: string; instagram: string; whatsapp: string; site: string };
  sticky: { early: string; left: string; full: string; cta: string };
  sheet: {
    tabs: Record<Intent, string>;
    titles: Record<Intent, string>;
    bodies: Record<Intent, string>;
    pickModules: string;
    pickHint: string;
    message: string;
    whatsapp: string;
    instagram: string;
    instagramHint: string;
    copy: string;
    copied: string;
    selected: string;
    or: string;
    form: string;
    privacy: string;
    close: string;
    back: string;
    closedNote: string;
  };
  form: {
    title: string;
    name: string;
    email: string;
    phone: string;
    note: string;
    optional: string;
    submit: string;
    sending: string;
    successTitle: string;
    successBody: string;
    ref: string;
    another: string;
    errors: { name: string; email: string; phone: string; modules: string; generic: string; notConfigured: string; rateLimited: string; closed: string };
  };
  messages: { join: string; free: string; modules: string; source: string };
  dates: { months: string[] };
}
