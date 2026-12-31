/**
 * The bootcamp campaign (/bootcamp) in the admin panel: its offer and every
 * text on the page, in the same field language as the website sections
 * (lib/cms/schema.ts), so the same editor, drafts, preview, publishing,
 * version history and checks apply.
 *
 * Text sections mirror the page copy (content/bootcamp/types.ts): each
 * top-level group is named after a part of the copy (hero, board, quiz...)
 * and its fields after that part's keys. lib/bootcamp/cms.ts maps stored
 * sections onto the copy and builds the editor's starting text from the
 * built-in copy. A few groups are not copy: "profile" (instructor name,
 * photo and link) and "people" (testimonials); the mapping handles them.
 *
 * Every text section is bilingual: the campaign is published in
 * Azerbaijani and English together, so a text filled in one language and
 * empty in the other blocks publishing.
 */
import type { Field, SectionDef } from "./schema";

type TextOpts = Partial<Extract<Field, { kind: "text" }>>;
const t = (name: string, label: string, extra: TextOpts = {}): Field => ({ kind: "text", name, label, max: 300, required: true, ...extra });
const opt = (name: string, label: string, extra: TextOpts = {}): Field => t(name, label, { required: false, ...extra });
const para = (name: string, label: string, extra: TextOpts = {}): Field => t(name, label, { multiline: true, max: 1500, ...extra });
const list = (name: string, label: string, help?: string): Field => ({ kind: "list", name, label, help });
const group = (name: string, label: string, fields: Field[], help?: string): Field => ({ kind: "group", name, label, fields, help });
const ph = (placeholders: string[], keep = true): TextOpts => ({ placeholders, keepPlaceholders: keep });

const PATH = "/bootcamp";
const section = (key: string, title: string, description: string, fields: Field[], path = PATH): SectionDef => ({
  key,
  title,
  group: "Bootcamp campaign",
  description,
  path,
  fields,
  bilingual: true,
});

/** Content entry holding the campaign status (draft, live, closed). Set from the Bootcamp overview, never through a section editor. */
export const BOOTCAMP_STATUS_KEY = "bootcampStatus";
export const BOOTCAMP_OFFER_KEY = "bootcampOffer";

export const bootcampOfferDef: SectionDef = {
  key: BOOTCAMP_OFFER_KEY,
  title: "Offer and prices",
  group: "Bootcamp campaign",
  description: "Prices, the early registration offer and bonus, campaign dates, places and the WhatsApp and Instagram contacts.",
  path: `${PATH}#qiymet`,
  fields: [
    group("price", "Price", [
      { kind: "number", name: "regularPrice", label: "Regular price", required: true, min: 1, max: 100000, help: "The normal price of the digital bootcamp, paid once." },
      {
        kind: "select",
        name: "currency",
        label: "Currency",
        required: true,
        options: [
          { value: "AZN", label: "AZN (manat)" },
          { value: "USD", label: "USD" },
          { value: "EUR", label: "EUR" },
        ],
      },
    ]),
    group(
      "early",
      "Early registration",
      [
        { kind: "toggle", name: "enabled", label: "Offer an early registration price" },
        { kind: "number", name: "price", label: "Early price", min: 0, max: 100000, help: "Lower than the regular price. Visitors see the regular price crossed out next to it." },
        { kind: "date", name: "endsOn", label: "Last day of the early price", help: "Optional. The early price ends after this day (Baku time)." },
        { kind: "number", name: "seats", label: "Early places", min: 1, max: 10000, integer: true, help: "Optional. The early price also ends once this many places are taken (see Places)." },
        { kind: "toggle", name: "bonusEnabled", label: "Offer the bonus with the early price", help: "The bonus is shown only while the early price applies. Its wording is in Page text, Offer box and Questions and answers." },
      ],
      "The early price ends on its last day or when the early places are taken, whichever comes first."
    ),
    group("dates", "Campaign dates", [
      { kind: "date", name: "startsOn", label: "Registration opens on", help: "Optional. Before this day the page says when registration opens; messages still work." },
      { kind: "date", name: "endsOn", label: "Registration closes after", help: "Optional. After this day the page shows that registration is closed." },
    ]),
    group(
      "availability",
      "Places",
      [
        { kind: "toggle", name: "show", label: "Show how many early places are left", help: "Needs a number of early places. Shown on the offer box and the phone bar." },
        {
          kind: "select",
          name: "source",
          label: "Count taken places from",
          options: [
            { value: "enrolments", label: "Paid whole-bootcamp enrolments in this admin panel (automatic)" },
            { value: "manual", label: "A number I enter below" },
          ],
          help: "Automatic counts the bootcamp course's active enrolments marked paid. Never enter a number that is not real.",
        },
        { kind: "number", name: "taken", label: "Places taken (only when entered by hand)", min: 0, max: 10000, integer: true },
      ],
      "Only real, confirmed registrations. With the switch off, no count appears anywhere."
    ),
    group("contacts", "WhatsApp and Instagram", [
      { kind: "phone", name: "whatsapp", label: "WhatsApp number", placeholder: "+48 502 909 557", help: "With the country code. Every WhatsApp button opens a chat with this number." },
      {
        kind: "url",
        name: "instagramDm",
        label: "Instagram message link",
        placeholder: "https://ig.me/m/alishniftaliyev",
        hosts: ["ig.me", "instagram.com"],
        hostsMessage: "Use https://ig.me/m/<account> (opens a direct message) or an instagram.com link.",
      },
      { kind: "url", name: "instagramProfile", label: "Instagram profile", placeholder: "https://www.instagram.com/alishniftaliyev/", hosts: ["instagram.com"], hostsMessage: "Use the profile link on instagram.com." },
      { kind: "text", name: "instagramHandle", label: "Instagram name shown to visitors", localized: false, required: true, max: 60, help: "For example @alishniftaliyev." },
      { kind: "toggle", name: "tagMessagesWithSource", label: "Add the visitor's campaign source to the pre-filled message", help: "For example \"Source: instagram / story\", from the link they came in on." },
    ]),
  ],
};

/** Campaign fields of a module of the bootcamp course (stored with the module, in course_modules.content.campaign). */
export const bootcampModuleFields: Field = group(
  "campaign",
  "On the bootcamp page",
  [
    { kind: "toggle", name: "show", label: "Show this module on the bootcamp page", help: "Independent of whether students can open it yet: paid modules can be announced before they are published." },
    { kind: "toggle", name: "free", label: "Free module", help: "Marked Free on the page and offered as the free first step. Access is still given by hand." },
    opt("length", "Length shown", { max: 40, help: "For example \"5+ hours\" or \"31 short videos\"." }),
    { kind: "number", name: "hours", label: "Video hours (for the programme chart)", min: 0, max: 200, help: "Optional. Leave empty to leave the module out of the chart." },
    para("text", "Topics", { required: false, max: 1200, help: "Shown when a visitor opens the module." }),
    opt("project", "Project", { max: 300 }),
  ],
  "How the module appears on /bootcamp. The module title above is shared with the course."
);

export const BOOTCAMP_TEXT_SECTIONS: SectionDef[] = [
  section("bootcampHero", "First screen", "The headline, introduction and buttons, the page title in search results and the preview banner.", [
    group("hero", "First screen", [
      t("kicker", "Line above the headline", { max: 120 }),
      t("quote", "Headline, first line", { max: 120 }),
      t("question", "Headline, second line", { max: 120 }),
      para("lead", "Introduction", { max: 600 }),
      para("year", "Line under the introduction", { max: 300 }),
      t("ctaJoin", "Main button", { max: 60 }),
      t("ctaFree", "Second button", { max: 60 }),
      opt("trust", "Small line under the buttons", { max: 200 }),
    ]),
    group("header", "Top bar", [
      t("cta", "Button in the top bar", { max: 60, ...ph(["{price}"], false), help: "{price} is replaced with the current price." }),
      t("home", "Logo link (read aloud by screen readers)", { max: 80 }),
    ]),
    group("meta", "Search results and link previews", [
      t("title", "Page title", { max: 70 }),
      para("description", "Description", { max: 200 }),
      t("courseName", "Course name", { max: 80, help: "Used in the application confirmation email." }),
    ]),
    group("preview", "Preview banner", [para("banner", "Banner text", { max: 300, help: "Shown only on the preview while the campaign is a draft." })]),
  ]),
  section("bootcampBoard", "Sales chart question", "The interactive chart next to the headline: ten charts against four questions.", [
    group("board", "Sales chart question", [
      t("question", "Question", { max: 160 }),
      t("optCharts", "First button (ten charts)", { max: 60 }),
      t("optQuestions", "Second button (four questions)", { max: 60 }),
      t("chartsStrong", "After the first button: bold line", { max: 160 }),
      t("chartsText", "After the first button: text", { max: 200 }),
      {
        kind: "items",
        name: "steps",
        label: "The four questions",
        itemLabel: "Question",
        titleField: "q",
        help: "Shown one by one on the chart. The chart itself has four steps, so keep four questions.",
        fields: [t("q", "Question", { max: 80 }), t("a", "Answer", { max: 120 })],
      },
      t("answerStrong", "Conclusion: bold line", { max: 200 }),
      t("answerText", "Conclusion: text", { max: 200 }),
      t("note", "Note under the chart", { max: 160 }),
      t("replay", "Replay button", { max: 40 }),
      t("lastYear", "Legend: last year", { max: 40 }),
      t("thisYear", "Legend: this year", { max: 40 }),
      t("store", "Store label", { max: 30, ...ph(["{n}"]), help: "{n} is the store number." }),
      t("chartsLabel", "Description of the ten charts (read aloud)", { max: 160 }),
      t("chartLabel", "Description of the chart (read aloud)", { max: 160 }),
    ]),
  ]),
  section("bootcampChecklist", "Checklist and five thoughts", "Which of these sound familiar, the reframe and the five thoughts that hold people back.", [
    group("checklist", "Checklist", [
      t("title", "Title", { max: 120 }),
      t("lead", "Introduction", { max: 200 }),
      list("items", "Statements", "One per line."),
      t("few", "Message when one or two are ticked", { max: 200 }),
      t("many", "Message when three or more are ticked", { max: 200 }),
      t("counter", "Counter", { max: 20, ...ph(["{n}", "{total}"]) }),
    ]),
    group("reframe", "Reframe", [t("title", "Title", { max: 160 }), para("text", "Text", { max: 800 })]),
    group("myths", "Five thoughts", [
      t("title", "Title", { max: 120 }),
      { kind: "items", name: "items", label: "Thoughts", itemLabel: "Thought", titleField: "q", fields: [t("q", "Thought", { max: 120 }), para("a", "Answer", { max: 400 })] },
    ]),
  ]),
  section("bootcampQuiz", "Quiz", "The three-question quiz and its result.", [
    group("quiz", "Quiz", [
      t("title", "Title", { max: 120 }),
      para("lead", "Introduction", { max: 300 }),
      {
        kind: "items",
        name: "questions",
        label: "Questions",
        itemLabel: "Question",
        titleField: "q",
        fields: [
          para("q", "Question", { max: 300 }),
          list("options", "Answers", "One per line, in the order shown."),
          {
            kind: "select",
            name: "correct",
            label: "Correct answer",
            required: true,
            numeric: true,
            options: [
              { value: "0", label: "First answer" },
              { value: "1", label: "Second answer" },
              { value: "2", label: "Third answer" },
              { value: "3", label: "Fourth answer" },
            ],
          },
          para("why", "Explanation after answering", { max: 400 }),
        ],
      },
      t("of", "Progress", { max: 40, ...ph(["{n}", "{total}"]) }),
      t("right", "After a correct answer", { max: 60 }),
      t("wrong", "After a wrong answer", { max: 80 }),
      t("next", "Next button", { max: 40 }),
      t("seeResult", "Result button", { max: 40 }),
      t("result", "Result label", { max: 40 }),
      t("score", "Score", { max: 20, ...ph(["{score}", "{total}"]) }),
      group("titles", "Result titles", [t("all", "All correct", { max: 120 }), t("two", "Two correct", { max: 120 }), t("low", "One or none correct", { max: 120 })]),
      group("texts", "Result texts", [para("all", "All correct", { max: 300 }), para("rest", "Otherwise", { max: 300 })]),
      t("restart", "Start again button", { max: 40 }),
      t("ctaJoin", "Join button", { max: 60 }),
      t("ctaFree", "Free module button", { max: 60 }),
    ]),
  ]),
  section("bootcampProgramme", "Programme", "The texts around the module list. The modules themselves are edited under Modules.", [
    group("programme", "Programme", [
      t("title", "Title", { max: 120 }),
      t("lead", "Introduction", { max: 200 }),
      t("free", "Free label", { max: 30 }),
      t("projectLabel", "Project label", { max: 30 }),
      t("mapTitle", "Chart title", { max: 80 }),
      t("mapNote", "Chart note", { max: 160 }),
      t("hours", "Hours label in the chart", { max: 20, ...ph(["{h}"]) }),
      { kind: "items", name: "facts", label: "Figures under the introduction", itemLabel: "Figure", titleField: "value", help: "Only true figures about the course content.", fields: [t("value", "Figure", { max: 30 }), t("label", "Label", { max: 80 })] },
      t("packageText", "Question about single modules", { max: 120 }),
      t("packageCta", "Its button", { max: 60 }),
    ]),
  ]),
  section("bootcampProjects", "Portfolio projects", "The six projects students build.", [
    group("projects", "Portfolio projects", [
      t("title", "Title", { max: 160 }),
      t("lead", "Introduction", { max: 300 }),
      t("note", "Note", { max: 300, help: "Says that the projects are teaching examples, not client work." }),
      {
        kind: "items",
        name: "items",
        label: "Projects",
        itemLabel: "Project",
        titleField: "title",
        hideable: true,
        fields: [
          t("tool", "Tool", { max: 40 }),
          t("title", "Title", { max: 120 }),
          para("text", "Text", { max: 300 }),
          {
            kind: "select",
            name: "visual",
            label: "Small illustration",
            required: true,
            options: [
              { value: "excel", label: "Excel: profit bars" },
              { value: "stats", label: "Statistics: two curves" },
              { value: "sql", label: "SQL: query lines" },
              { value: "sales", label: "Power BI: sales report" },
              { value: "hr", label: "Power BI: HR report" },
              { value: "python", label: "Python: trend line" },
            ],
          },
        ],
      },
    ]),
  ]),
  section("bootcampSupport", "Support and who it is for", "How students get help, the example card, and who the course is and is not for.", [
    group("support", "Support", [
      t("title", "Title", { max: 120 }),
      para("lead", "Introduction", { max: 500 }),
      { kind: "items", name: "items", label: "Points", itemLabel: "Point", titleField: "b", fields: [t("b", "Bold start", { max: 60 }), t("t", "Rest of the line", { max: 200 })] },
      group("card", "Example card", [
        t("title", "Title", { max: 80 }),
        t("code", "Error shown", { max: 120 }),
        t("whyTitle", "Why heading", { max: 60 }),
        para("why", "Why", { max: 400 }),
        t("fixTitle", "Fix heading", { max: 60 }),
        para("fix", "Fix", { max: 400 }),
      ]),
    ]),
    group("fit", "Who it is for", [
      t("title", "Title", { max: 120 }),
      t("yesTitle", "For you if", { max: 60 }),
      list("yes", "For you if: points", "One per line."),
      t("noTitle", "Not for you if", { max: 60 }),
      list("no", "Not for you if: points", "One per line. Never promise a job."),
    ]),
  ]),
  section("bootcampInstructor", "Instructor", "Alish's photo, introduction and day-to-day work.", [
    group("profile", "Photo and name", [
      { kind: "image", name: "photo", label: "Photograph", help: "A square or portrait photo works best. Upload it here or choose it from the media library." },
      { kind: "text", name: "name", label: "Name", localized: false, required: true, max: 80 },
      { kind: "url", name: "linkedinUrl", label: "LinkedIn profile link", hosts: ["linkedin.com"], hostsMessage: "Use the profile link on linkedin.com." },
    ]),
    group("instructor", "Texts", [
      t("title", "Title", { max: 80 }),
      list("paragraphs", "Introduction", "One paragraph per line."),
      t("credentialsTitle", "Day-to-day work: title", { max: 80 }),
      list("credentials", "Day-to-day work", "One per line. Only real roles and qualifications."),
      t("linkedin", "LinkedIn link text", { max: 60 }),
    ]),
  ]),
  section("bootcampTestimonials", "Student testimonials", "Real reviews from students, each with their permission. Without approved reviews the section is hidden.", [
    {
      kind: "items",
      name: "people",
      label: "Testimonials",
      itemLabel: "Testimonial",
      titleField: "name",
      hideable: true,
      help: "Only the student's own words. Never edit them into something they did not say, and never invent a review.",
      fields: [
        { kind: "text", name: "quote", label: "Their words", localized: false, multiline: true, required: true, max: 800 },
        { kind: "text", name: "name", label: "Name", localized: false, required: true, max: 80 },
        { kind: "text", name: "role", label: "Role or city", localized: false, max: 120, help: "Optional." },
        {
          kind: "select",
          name: "language",
          label: "Show it on",
          required: true,
          initial: "all",
          options: [
            { value: "all", label: "Both pages" },
            { value: "az", label: "The Azerbaijani page only" },
            { value: "en", label: "The English page only" },
          ],
        },
        { kind: "image", name: "photo", label: "Photo", help: "Optional, and only with their permission." },
        { kind: "toggle", name: "approved", label: "The student agreed in writing to publish this", help: "Required: unapproved testimonials are never shown." },
      ],
    },
    group("testimonials", "Section texts", [t("title", "Title", { max: 80 }), para("placeholder", "Note shown on the preview while there are no testimonials", { max: 300 })]),
  ]),
  section("bootcampPricing", "Offer box", "What the price includes and every line in the offer box. Prices and dates are under Offer.", [
    group("pricing", "Offer box", [
      t("title", "Title", { max: 80 }),
      {
        kind: "items",
        name: "includes",
        label: "What is included",
        itemLabel: "Line",
        titleField: "b",
        hideable: true,
        fields: [
          t("b", "Bold start", { max: 80, ...ph(["{seats}"], false) }),
          opt("t", "Rest of the line", { max: 200, ...ph(["{seats}"], false) }),
          { kind: "toggle", name: "bonus", label: "This is the bonus", help: "Shown only while the early price and the bonus apply." },
        ],
      },
      t("earlyLabel", "Label above the early price", { max: 60 }),
      t("regularLabel", "Label above the regular price", { max: 60 }),
      t("priceLabel", "Label above the price (no early price)", { max: 60 }),
      t("oneTime", "One-time payment line", { max: 80 }),
      t("earlyNote", "Early places line", { max: 120, ...ph(["{seats}"], false) }),
      t("fullNote", "When the early places are taken", { max: 120 }),
      t("until", "Early price end date", { max: 60, ...ph(["{date}"]) }),
      para("opens", "Before registration opens", { max: 200, ...ph(["{date}"]) }),
      t("seatsLeft", "Places left", { max: 80, ...ph(["{left}", "{seats}"]) }),
      t("cta", "Button", { max: 60 }),
      para("release", "How the modules are released", { max: 300 }),
      para("packages", "Single modules", { max: 300 }),
      t("packagesCta", "Single modules button", { max: 60 }),
      t("closedTitle", "Registration closed: title", { max: 80 }),
      para("closedText", "Registration closed: text", { max: 300 }),
      t("closedCta", "Registration closed: button", { max: 60 }),
    ]),
  ]),
  section("bootcampFaq", "Questions and answers", "The questions people ask before joining.", [
    group("faq", "Questions and answers", [
      t("title", "Title", { max: 120 }),
      {
        kind: "items",
        name: "items",
        label: "Questions",
        itemLabel: "Question",
        titleField: "q",
        hideable: true,
        fields: [
          t("q", "Question", { max: 200 }),
          para("a", "Answer", { max: 1200 }),
          para("bonus", "Sentence added while the bonus is offered", { required: false, max: 300, ...ph(["{seats}"], false), help: "Optional. Added to the answer only while the early bonus applies." }),
        ],
      },
    ]),
  ]),
  section("bootcampClosing", "Final call, footer and phone bar", "The last section, the footer and the bar at the bottom of phone screens.", [
    group("final", "Final call", [
      t("title", "Title", { max: 160 }),
      para("text", "Text", { max: 500 }),
      t("cta", "Button", { max: 60 }),
      t("psLabel", "P.S. label", { max: 10 }),
      para("ps", "P.S.", { max: 300 }),
      t("psCta", "P.S. button", { max: 60 }),
    ]),
    group("sticky", "Phone bar", [
      t("early", "Early price label", { max: 40 }),
      t("left", "Places left", { max: 40, ...ph(["{left}"]) }),
      t("full", "Label without an early price", { max: 40 }),
      t("cta", "Button", { max: 30 }),
    ]),
    group("footer", "Footer", [t("line", "Line", { max: 120 }), t("instagram", "Instagram link", { max: 40 }), t("whatsapp", "WhatsApp link", { max: 40 }), t("site", "Main website link", { max: 120 })]),
  ]),
  section("bootcampRegistration", "Registration panel and form", "The panel every button opens, and the application form.", [
    group("sheet", "Registration panel", [
      group("tabs", "Tabs", [t("join", "Join", { max: 30 }), t("free", "Free module", { max: 30 }), t("modules", "Single modules", { max: 30 })]),
      group("titles", "Titles", [t("join", "Join", { max: 80 }), t("free", "Free module", { max: 80 }), t("modules", "Single modules", { max: 80 })]),
      group("bodies", "Texts", [para("join", "Join", { max: 300 }), para("free", "Free module", { max: 300 }), para("modules", "Single modules", { max: 300 })]),
      t("pickModules", "Module list label", { max: 40 }),
      t("pickHint", "Hint when no module is chosen", { max: 80 }),
      t("message", "Message label", { max: 40 }),
      t("whatsapp", "WhatsApp button", { max: 40 }),
      t("instagram", "Instagram button", { max: 40 }),
      t("instagramHint", "After copying for Instagram", { max: 200, ...ph(["{handle}"], false) }),
      t("copy", "Copy button", { max: 40 }),
      t("copied", "Copied", { max: 30 }),
      t("selected", "Text selected (when copying is blocked)", { max: 60 }),
      t("or", "Or", { max: 10 }),
      t("form", "Form button", { max: 60 }),
      t("privacy", "Privacy line", { max: 200 }),
      t("close", "Close", { max: 20 }),
      t("back", "Back", { max: 20 }),
      t("closedNote", "Registration closed note", { max: 200 }),
    ]),
    group("form", "Application form", [
      t("title", "Title", { max: 60 }),
      t("name", "Name field", { max: 40 }),
      t("email", "Email field", { max: 40 }),
      t("phone", "WhatsApp field", { max: 40 }),
      t("note", "Note field", { max: 40 }),
      t("optional", "Optional", { max: 20 }),
      t("submit", "Send button", { max: 40 }),
      t("sending", "While sending", { max: 30 }),
      t("successTitle", "Sent: title", { max: 80 }),
      para("successBody", "Sent: text", { max: 400, help: "Keep saying that applying does not open access by itself." }),
      t("ref", "Application number", { max: 60, ...ph(["{ref}"]) }),
      t("another", "Close button after sending", { max: 30 }),
      group("errors", "Error messages", [
        t("name", "Name missing", { max: 120 }),
        t("email", "Email invalid", { max: 120 }),
        t("phone", "Number invalid", { max: 160 }),
        t("modules", "No module chosen", { max: 120 }),
        t("generic", "Not sent", { max: 200 }),
        t("notConfigured", "Form not working", { max: 200 }),
        t("rateLimited", "Too many attempts", { max: 160 }),
        t("closed", "Registration closed", { max: 160 }),
      ]),
    ]),
  ]),
  section("bootcampMessages", "Pre-filled messages", "The WhatsApp and Instagram messages visitors send with one tap.", [
    group(
      "messages",
      "Pre-filled messages",
      [
        para("join", "Join", { max: 400 }),
        para("free", "Free module", { max: 400 }),
        para("modules", "Single modules", { max: 400, ...ph(["{modules}"]), help: "{modules} is replaced with the chosen modules, for example \"Module 3 (SQL), Module 4 (Power BI)\"." }),
        t("source", "Source line", { max: 80, ...ph(["{source}"]), help: "Added only when that option is on under Offer." }),
      ],
      "Visitors can change the text before sending it."
    ),
  ]),
];

export const BOOTCAMP_SECTIONS: SectionDef[] = [bootcampOfferDef, ...BOOTCAMP_TEXT_SECTIONS];
export const isBootcampSection = (key: string) => BOOTCAMP_SECTIONS.some((s) => s.key === key);

type Obj = Record<string, unknown>;
type Issue = { path: string; label: string; message: string };
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});

/**
 * Rules across fields, checked with the field rules before publishing
 * (lib/cms/validate.ts). Pure, so the editor shows them as you type.
 */
export const SECTION_CHECKS: Record<string, (data: Obj) => Issue[]> = {
  [BOOTCAMP_OFFER_KEY]: (d) => {
    const issues: Issue[] = [];
    const regular = num(obj(d.price).regularPrice);
    const early = obj(d.early);
    const dates = obj(d.dates);
    const availability = obj(d.availability);
    if (early.enabled === true) {
      const price = num(early.price);
      if (price === null) issues.push({ path: "early.price", label: "Early registration › Early price", message: "Enter the early price, or turn the early price off." });
      else if (regular !== null && price >= regular) issues.push({ path: "early.price", label: "Early registration › Early price", message: "Must be lower than the regular price, or visitors would see a discount that is not real." });
    }
    const starts = typeof dates.startsOn === "string" ? dates.startsOn : "";
    const ends = typeof dates.endsOn === "string" ? dates.endsOn : "";
    if (starts && ends && ends < starts) issues.push({ path: "dates.endsOn", label: "Campaign dates › Registration closes after", message: "Must be on or after the day registration opens." });
    if (availability.show === true && num(early.seats) === null) issues.push({ path: "availability.show", label: "Places › Show how many early places are left", message: "Enter the number of early places first, or turn this off." });
    if (availability.source === "manual" && num(availability.taken) === null && availability.show === true) issues.push({ path: "availability.taken", label: "Places › Places taken", message: "Enter the real number of places taken." });
    return issues;
  },
  bootcampBoard: (d) => {
    const steps = obj(d.board).steps;
    const shown = Array.isArray(steps) ? steps.filter((s) => !obj(s)._hidden).length : 0;
    return shown === 4 ? [] : [{ path: "board.steps", label: "Sales chart question › The four questions", message: `The chart has four steps: keep exactly four questions (now ${shown}).` }];
  },
  bootcampQuiz: (d) => {
    const issues: Issue[] = [];
    const questions = obj(d.quiz).questions;
    (Array.isArray(questions) ? questions : []).forEach((q, i) => {
      const o = obj(q);
      const options = obj(o.options);
      const counts = (["en", "az"] as const).map((l) => (Array.isArray(options[l]) ? (options[l] as unknown[]).filter((x) => typeof x === "string" && x.trim()).length : 0));
      const correct = num(o.correct) ?? Number(o.correct);
      const label = `Quiz › Question ${i + 1}`;
      if (counts[0] < 2) issues.push({ path: `quiz.questions.${i}.options`, label, message: "Give at least two answers." });
      if (counts[0] !== counts[1]) issues.push({ path: `quiz.questions.${i}.options`, label, message: `The English and Azerbaijani answers differ in number (${counts[0]} and ${counts[1]}).` });
      if (Number.isFinite(correct) && correct >= counts[0]) issues.push({ path: `quiz.questions.${i}.correct`, label, message: "The correct answer must be one of the answers listed." });
    });
    return issues;
  },
};
