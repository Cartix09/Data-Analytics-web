/**
 * English UI and page copy (default locale).
 *
 * The `Dictionary` type is derived from this object; `az.ts` must provide the
 * same shape, so TypeScript fails the build if a translation is missing.
 * Long-form collections (courses, services, FAQ, founder) live in
 * `content/data/{en,az}.ts`.
 *
 * Brand and product names stay unchanged in every locale: ANLYTICS,
 * Power BI, SQL, Python, PL-300, DAX, Microsoft Teams, Google Classroom.
 */
const enDict = {
  meta: {
    localeName: "English",
    localeShort: "EN",
    htmlLang: "en",
    ogLocale: "en_US",
    siteTitle: "ANLYTICS | Analytics consulting and Power BI training",
    siteDescription:
      "ANLYTICS builds Power BI dashboards, automates reporting and audits analytics for companies, and trains professionals in Power BI, SQL and Python.",
    pages: {
      home: {
        title: "ANLYTICS | Analytics consulting and Power BI training",
        description:
          "Power BI dashboards, reporting automation, analytics audits and corporate training for teams. Practical Power BI, SQL and Python courses for professionals.",
      },
      courses: {
        title: "Courses",
        description:
          "Cohort and self-paced analytics programs in Power BI, SQL and Python, plus corporate training for teams.",
      },
      consulting: {
        title: "Consulting",
        description:
          "Power BI dashboard builds, reporting automation, analytics audits and corporate training for companies.",
      },
      about: {
        title: "About",
        description:
          "ANLYTICS is led by Alish Niftaliyev, Expert Data Analyst at Procter & Gamble and PL-300 instructor.",
      },
      resources: {
        title: "Resources",
        description:
          "The Analytics Journal: practical notes on Power BI, SQL, Python, dashboard design and reporting automation.",
      },
      contact: {
        title: "Contact",
        description:
          "Consulting inquiries, corporate training and course questions. We reply within one business day.",
      },
      studentHub: {
        title: "Student Hub",
        description: "Course materials, live sessions and availability for enrolled ANLYTICS students.",
      },
      learn: {
        title: "Learning portal",
        description: "Your enrolled ANLYTICS courses, modules and lessons.",
      },
      privacy: { title: "Privacy", description: "How ANLYTICS collects and uses personal data." },
      terms: { title: "Terms", description: "Terms for using the ANLYTICS website and services." },
    },
  },

  nav: {
    courses: "Courses",
    consulting: "Consulting",
    resources: "Resources",
    about: "About",
    contact: "Contact",
    studentLogin: "Student portal",
    bookConsultation: "Book a consultation",
    bookShort: "Book a call",
    skipToContent: "Skip to main content",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    menu: "Menu",
    primary: "Primary",
    home: "ANLYTICS home",
    language: "Language",
    switchingLanguage: "Switching language",
  },

  common: {
    illustrative: "Illustrative data",
    illustrativeNote: "Sample figures for demonstration. Not client results.",
    learnMore: "Learn more",
    viewAll: "View all",
    comingSoon: "Coming soon",
    optional: "optional",
    close: "Close",
    back: "Back",
    week: "Week",
    weeks: "weeks",
    minutes: "min",
    or: "or",
    showTable: "Show data table",
    hideTable: "Hide data table",
    breadcrumb: "Breadcrumb",
  },

  home: {
    hero: {
      eyebrow: "Analytics consulting and training",
      h1: "Turn scattered data into reporting your team trusts.",
      subhead:
        "ANLYTICS builds Power BI dashboards, automates recurring reports and audits analytics setups for companies. We also train analysts and teams in Power BI, SQL and Python, using the methods we apply in client work.",
      primaryCta: "Book a consultation",
      secondaryCta: "Explore courses",
      microTrust: "Led by Alish Niftaliyev, Expert Data Analyst at Procter & Gamble and PL-300 instructor.",
    },
    paths: {
      eyebrow: "Two ways to work with us",
      title: "One practice, two audiences.",
      business: {
        label: "For companies",
        title: "Reporting, automation and training for your team.",
        body: "We design the dashboards leadership uses, replace manual report assembly with scheduled refreshes, and train the people who will maintain the work.",
        cta: "Explore consulting",
        items: ["Dashboard builds", "Reporting automation", "Analytics audit", "Corporate training"],
      },
      learn: {
        label: "For professionals",
        title: "Become the analyst your team relies on.",
        body: "Cohort and self-paced programs in Power BI, SQL and Python, built around the reporting work analysts do every week.",
        cta: "See all courses",
        items: ["Power BI and PL-300", "SQL for Analysts", "Python for Analysts"],
      },
    },
    services: {
      eyebrow: "Consulting",
      title: "Focused engagements with a clear deliverable.",
      body: "Each engagement starts with the decision the reporting should support and ends with something your team can run without us.",
      seeAll: "All consulting services",
      cta: "Book a consultation",
    },
    method: {
      eyebrow: "Method",
      title: "Audit. Model. Build. Automate.",
      body: "The same four steps guide every consulting engagement and structure every course we teach.",
    },
    scenarios: {
      eyebrow: "Reporting automation",
      title: "What changes when a weekly report runs itself.",
      body: "A typical automation project replaces hours of exporting, pasting and reconciling with a governed model that refreshes on a schedule.",
    },
    courses: {
      eyebrow: "Courses",
      title: "Programs organised around outcomes.",
      body: "Cohort and self-paced programs taught with realistic business datasets and weekly deliverables.",
      viewAll: "View all courses",
    },
    founder: {
      eyebrow: "Founder",
      title: "A working analyst who teaches.",
      readMore: "Read more about ANLYTICS",
      linkedin: "LinkedIn profile",
    },
    faq: { eyebrow: "FAQ", title: "Questions, answered." },
  },

  dashboard: {
    windowTitle: "Performance overview",
    ariaLabel: "Interactive illustrative analytics dashboard",
    scenarioLabel: "Scenario",
    periodLabel: "Period",
    regionLabel: "Region",
    scenarios: {
      sales: "Sales",
      supply: "Supply",
      finance: "Finance",
    },
    periods: { "3m": "3M", "6m": "6M", "12m": "12M" },
    periodsLong: { "3m": "Last 3 months", "6m": "Last 6 months", "12m": "Last 12 months" },
    regions: { all: "All", north: "North", central: "Central", south: "South" },
    kpis: {
      revenue: "Revenue",
      margin: "Gross margin",
      orders: "Orders",
      aov: "Avg. order value",
      forecastAccuracy: "Forecast accuracy",
      onTime: "On-time delivery",
      stockCover: "Stock cover",
      backorders: "Backorders",
      opex: "Operating cost",
      cash: "Cash conversion",
      budgetVariance: "Budget variance",
      dso: "Days sales outstanding",
    },
    series: {
      actual: "Actual",
      plan: "Plan",
      priorYear: "Prior year",
    },
    charts: {
      trend: "Trend vs plan",
      byCategory: "By category",
    },
    categories: {
      sales: ["Retail", "Online", "Wholesale", "Partners", "Export"],
      supply: ["Plant A", "Plant B", "DC North", "DC South", "3PL"],
      finance: ["Payroll", "Logistics", "Marketing", "Facilities", "IT"],
    },
    vsPrior: "vs prior year",
    pp: "pp",
    granularity: { "3m": "weekly", "6m": "twice a month", "12m": "monthly" },
    legend: "Legend",
    days: "days",
    tableCaption: "Data shown in the chart",
    period: "Period",
    hint: "Hover or tap the chart to read values. Use arrow keys when focused.",
  },

  beforeAfter: {
    label: "Weekly sales report",
    before: "Before",
    after: "After",
    beforeTitle: "Manual assembly",
    afterTitle: "Automated model",
    beforeSteps: [
      { t: "Export spreadsheets from several systems", v: "" },
      { t: "Copy, clean and reconcile by hand", v: "" },
      { t: "Rebuild pivot tables and charts", v: "" },
      { t: "Email static file, answer follow-ups", v: "" },
    ],
    afterSteps: [
      { t: "Sources connected to one data model", v: "auto" },
      { t: "Validation rules flag gaps before refresh", v: "auto" },
      { t: "Dashboard refreshes on schedule", v: "06:00" },
      { t: "Leaders filter the view they need", v: "live" },
    ],
    beforeTotal: "Repeated by hand every week",
    afterTotal: "Review, not rebuild",
    note: "Illustrative example of a typical engagement, not a specific client.",
  },

  coursesPage: {
    hero: {
      eyebrow: "Courses",
      title: "Programs for analysts and teams at every stage.",
      subtitle:
        "Cohort programs for working analysts, self-paced courses for upskilling, and corporate training for teams. Every program is taught with realistic business reporting.",
    },
    filterLabel: "Filter courses",
    resultsCount: "{n} programs",
    teams: {
      eyebrow: "For teams",
      title: "Bring ANLYTICS training to your team.",
      body: "Power BI, SQL and reporting workflows taught against your team's own data, on your schedule, with a capstone your business can use.",
      cta: "Discuss team training",
    },
    notSure: {
      eyebrow: "Not sure where to start?",
      title: "Tell us what you are trying to achieve.",
      body: "A short message or a 15-minute call is usually enough to recommend the right program, or to tell you honestly that another option fits better.",
      cta: "Get in touch",
    },
  },

  courseFilters: {
    all: "All",
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
    cohort: "Cohort",
    selfPaced: "Self-paced",
    forTeams: "For teams",
    emptyTitle: "No programs match this filter yet.",
    emptyBody: "Ask us about a custom training path. We scope corporate programs around your team's data and workflows.",
    emptyCta: "Book a consultation",
  },

  courseCard: {
    viewCourse: "View course",
    joinWaitlist: "Join the waitlist",
    comingSoon: "Coming soon",
    enrolling: "Enrolling",
    level: { Beginner: "Beginner", Intermediate: "Intermediate", Advanced: "Advanced" },
    format: { Cohort: "Cohort", "Self-paced": "Self-paced", Hybrid: "Hybrid" },
  },

  courseDetail: {
    breadcrumbCourses: "Courses",
    applyCta: "Apply for the next cohort",
    waitlistCta: "Join the waitlist",
    syllabusCta: "See the curriculum",
    taughtBy: "Taught by",
    facts: {
      format: "Format",
      duration: "Duration",
      level: "Level",
      status: "Status",
      open: "Applications open",
      waitlist: "Waitlist",
    },
    outcomes: {
      eyebrow: "Outcomes",
      title: "What you will be able to do.",
      body: "Concrete skills you can use at work by the end of the program.",
    },
    audience: {
      eyebrow: "Who it is for",
      title: "Is this program right for you?",
      fit: "A good fit if",
      notFit: "Probably not the right fit if",
    },
    curriculum: {
      eyebrow: "Curriculum",
      title: "Week by week.",
      body: "Each week opens with a business problem and closes with a deliverable reviewed by the instructor.",
      goals: "Learning goals",
      deliverable: "Deliverable",
      expandAll: "Expand all",
      collapseAll: "Collapse all",
    },
    capstone: { eyebrow: "Capstone", title: "A portfolio project, not a toy demo." },
    cadence: { title: "How the program runs" },
    tools: { title: "Tools and prerequisites", prerequisites: "Prerequisites", tools: "Tools" },
    why: { eyebrow: "Why this program", title: "What makes it different." },
    pricing: {
      eyebrow: "Pricing",
      body: "After you apply, we send the cohort price, payment plan options and a link to book a short fit call.",
      apply: "Apply now",
      ask: "Ask a question first",
    },
    instructor: { eyebrow: "Instructor", title: "Taught by a working analyst.", linkedin: "Connect on LinkedIn" },
    faq: { eyebrow: "FAQ", title: "Common questions." },
    apply: {
      eyebrow: "Apply",
      title: "Apply for the next cohort.",
      body: "We read every application personally and will tell you honestly whether this cohort is a good fit.",
      waitlistTitle: "Join the waitlist.",
      waitlistBody: "This program is not enrolling yet. Leave your details and we will contact you when the first cohort opens.",
      chatFirst: "Prefer to talk first?",
      chatLink: "Send us a question",
    },
  },

  consultingPage: {
    hero: {
      eyebrow: "Consulting",
      title: "Reporting your leadership can rely on.",
      subtitle:
        "Power BI dashboard builds, reporting automation, analytics audits and corporate training, delivered by a team that works with business reporting every day.",
      primaryCta: "Book a consultation",
      secondaryCta: "See how we work",
    },
    services: {
      eyebrow: "Services",
      title: "Hands-on support for teams that need working reporting.",
      outcomes: "Outcomes",
      deliverables: "Deliverables",
    },
    scenarios: {
      eyebrow: "Reporting scenarios",
      title: "Formats we build for finance, operations and sales.",
      body: "These dashboards use generated sample data to show layout and interaction. Real client work is shared privately on calls, under NDA where needed.",
      cta: "Book a private walkthrough",
      secondary: "Email us first",
    },
    beforeAfter: {
      eyebrow: "Reporting automation",
      title: "From manual Monday to a scheduled refresh.",
      body: "A typical automation engagement replaces hours of copying and reconciling with a governed model that refreshes on its own.",
    },
    engagement: { eyebrow: "Engagement models", title: "Three ways we usually work." },
    stacks: { eyebrow: "Stacks", title: "We work where your data already lives." },
    faq: { eyebrow: "FAQ", title: "Scoping, billing and the rest." },
    book: {
      eyebrow: "Book a consultation",
      title: "Tell us what your team needs to solve.",
      body: "A 30-minute call is usually enough to scope the work. If we are not the right fit, we will say so and suggest a better option.",
      points: [
        "Mutual NDA available before the call.",
        "Remote first, on-site for kickoff workshops when useful.",
        "Reply within one business day.",
      ],
    },
    finalCta: {
      primaryTitle: "Need dashboards or reporting automation?",
      primaryCta: "Book a consultation",
      secondaryTitle: "Want to train your analytics team?",
      secondaryCta: "Discuss team training",
    },
  },

  aboutPage: {
    hero: {
      eyebrow: "About",
      title: "Practical analytics for teams and professionals.",
      subtitle:
        "ANLYTICS is an analytics consultancy and school led by Alish Niftaliyev, Expert Data Analyst at Procter & Gamble, who teaches the methods he uses at work.",
    },
    founder: { eyebrow: "Founder", title: "Working analyst. Honest teacher.", credentials: "Background" },
    beliefs: { eyebrow: "Principles", title: "Five principles behind every dashboard and every course." },
    story: {
      eyebrow: "Why ANLYTICS exists",
      title: "Most analytics work starts at the edge of a messy spreadsheet.",
      paragraphs: [
        "Working in supply analytics at P&G, Alish kept seeing the same gap: junior analysts knew the tools but not the modeling, and leaders had dashboards that did not answer the question they were asking.",
        "ANLYTICS closes that gap from both sides. We teach realistic analytics workflows to people who want to grow as analysts, and we deliver dashboards and reporting for teams that want the work done properly the first time.",
      ],
    },
  },

  resourcesPage: {
    hero: {
      eyebrow: "Resources",
      title: "The Analytics Journal.",
      subtitle:
        "Practical breakdowns, templates and notes from real reporting work. The first issues are being written now. Subscribe and we will send them as they are published.",
    },
    topics: "Topics",
    allTopics: "All topics",
    upcoming: {
      eyebrow: "In progress",
      title: "First issues in the pipeline.",
      body: "We are writing the articles we wish we had earlier in our careers. No clickbait, no filler.",
    },
    empty: "No articles in this topic yet.",
  },

  contactPage: {
    hero: {
      eyebrow: "Contact",
      title: "Tell us what your team is trying to solve.",
      subtitle:
        "Scoping a dashboard, automating recurring reports, training a team or choosing a course: one inbox reads them all. We reply within one business day.",
    },
    formTitle: "Send a message",
    formNote: "We read every message personally.",
    callTitle: "Prefer a call?",
    callBody: "For consulting and corporate training, a short call is often faster than email.",
    callCta: "Book a 30-minute call",
    callUnavailable: "Online booking is being set up. Email us and we will propose a time.",
    emailTitle: "Prefer email?",
  },

  forms: {
    name: "Name",
    namePlaceholder: "Your full name",
    email: "Email",
    emailPlaceholder: "you@company.com",
    company: "Company",
    companyPlaceholder: "Where you work",
    role: "Current role",
    rolePlaceholder: "Analyst, finance manager, student...",
    message: "Message",
    whatAbout: "What is this about?",
    intents: {
      consulting: "Consulting inquiry",
      corporate: "Corporate training",
      course: "Course question",
      other: "Other",
    },
    messagePlaceholders: {
      consulting: "What you want to fix or build, your current tools and your timeline.",
      corporate: "Team size, current tools and what success looks like.",
      course: "Where you are now, where you want to be and any questions.",
      other: "Tell us what is on your mind.",
    },
    whyNow: "Why now?",
    whyNowPlaceholder: "What do you want to be able to do after the program?",
    timeZone: "Time zone",
    timeZonePlaceholder: "For example GMT+4 (Baku)",
    referral: "How did you hear about us?",
    referralPlaceholder: "LinkedIn, a colleague, search...",
    send: "Send message",
    sending: "Sending...",
    submitApplication: "Submit application",
    submitWaitlist: "Join the waitlist",
    sla: "We reply within one business day.",
    errors: {
      name: "Please enter your name.",
      email: "Please enter a valid email address.",
      message: "A sentence or two helps us reply properly.",
      role: "Please tell us your current role.",
      whyNow: "Please add a sentence or two.",
      slots: "Pick at least one time slot.",
      generic: "Something went wrong. Please try again or email us directly.",
      notConfigured: "Online messages are temporarily unavailable. Please email us directly.",
      rateLimited: "Too many attempts. Please wait a minute and try again.",
    },
    success: {
      contactTitle: "Message received.",
      contactBody: "We will reply within one business day. If it is urgent, you can also email",
      applicationTitle: "Application received.",
      applicationBody: "We will review it and reply within two business days with next steps.",
      waitlistTitle: "You are on the waitlist.",
      waitlistBody: "We will email you when enrollment opens.",
      availabilityTitle: "Availability received.",
      availabilityBody: "Thank you. We use these answers to choose session times that work for most students.",
      newsletter: "You are subscribed. The first issue is on its way.",
    },
  },

  newsletter: {
    heading: "The Analytics Journal",
    body: "Practical notes on dashboards, DAX, SQL and reporting habits that hold up at work.",
    subscribe: "Subscribe",
    privacy: "No spam. Unsubscribe in one click.",
    emailLabel: "Email address",
  },

  studentHub: {
    hero: {
      eyebrow: "Student Hub",
      title: "Everything for your current cohort in one place.",
      subtitle:
        "Course materials, live sessions and availability. Enrolled students can also sign in to the learning portal for lessons and recordings.",
    },
    portalCta: "Open the learning portal",
    classroom: {
      eyebrow: "Google Classroom",
      title: "Course materials and assignments.",
      body: "Materials and assignments are shared through Google Classroom.",
      cta: "Open Google Classroom",
      pending: "The Classroom link will be shared by your instructor.",
    },
    teams: {
      eyebrow: "Live sessions",
      title: "Weekly sessions on Microsoft Teams.",
      body: "Add the sessions to your calendar. Recordings are posted after each session.",
      cta: "Join on Teams",
      pending: "Link coming soon",
    },
    availability: {
      eyebrow: "Availability",
      title: "Tell us when you can join.",
      body: "We use this to choose session times that suit most students. Select every slot you could realistically attend. You can submit again to update it.",
      slotsLabel: "Times that work for you",
      note: "Note",
      notePlaceholder: "Anything we should know? (optional)",
      send: "Send availability",
    },
    materials: {
      eyebrow: "Materials",
      title: "Guides to get started and stay on track.",
      body: "Curated for the current cohort. New materials are added as we cover them.",
      cta: "Open material",
      pending: "Available soon",
    },
  },

  learn: {
    eyebrow: "Learning portal",
    signIn: {
      title: "Sign in to your courses.",
      subtitle:
        "Enter the email address you enrolled with. We will send you a secure sign-in link. You will only see the modules included in your enrollment.",
      emailLabel: "Enrollment email",
      submit: "Email me a sign-in link",
      sending: "Sending link...",
      sentTitle: "Check your inbox.",
      sentBody:
        "If this email is enrolled, a sign-in link is on its way. It expires in 15 minutes and works once. Check your spam folder if it does not arrive.",
      tryAgain: "Use a different email",
      help: "Access is granted by our team after payment is confirmed. If you paid recently and cannot sign in yet, email",
      devNote: "Development mode: the sign-in link is printed in the server console instead of being emailed.",
      notConfiguredTitle: "The learning portal is opening soon.",
      notConfiguredBody:
        "Secure sign-in is being set up. Enrolled students receive their course materials through the Student Hub in the meantime.",
      hubCta: "Go to the Student Hub",
    },
    errors: {
      expired: "That sign-in link has expired. Request a new one below.",
      invalid: "That sign-in link is not valid. Request a new one below.",
      used: "That sign-in link has already been used. Request a new one below.",
      rateLimited: "Too many requests. Please wait a few minutes and try again.",
      invalidEmail: "Please enter a valid email address.",
    },
    dashboard: {
      welcome: "Welcome back.",
      signedInAs: "Signed in as",
      signOut: "Sign out",
      intro: "These are the courses and modules in your enrollment. Locked modules can be added by contacting us.",
      noAccessTitle: "No modules assigned yet.",
      noAccessBody: "Your email is not linked to any modules at the moment. If you have paid, we will add your enrollment shortly. Contact us at",
      modulesUnlocked: "{a} of {b} modules unlocked",
      progress: "{a} of {b} lessons complete",
      continue: "Continue",
      open: "Open",
      locked: "Locked",
      notInEnrollment: "Not included in your enrollment.",
      requestAccess: "Ask about access",
      accessUntil: "Access until",
    },
    course: { backToPortal: "Back to portal", modules: "Modules" },
    module: { lessons: "{n} lessons", backToCourse: "Back to course" },
    lesson: {
      materials: "Materials",
      noVideo: "This lesson has no video. Use the materials below.",
      externalVideo: "This video is hosted externally.",
      openVideo: "Open video",
      markComplete: "Mark as complete",
      completed: "Completed",
      previous: "Previous lesson",
      next: "Next lesson",
      progressNote: "Progress is saved on this device.",
      types: { video: "Video", reading: "Reading", worksheet: "Worksheet", quiz: "Quiz", project: "Project" },
      help: "Need help with a lesson? Email",
    },
    verify: {
      title: "Finish signing in.",
      body: "For your security, confirm the sign-in from this device.",
      button: "Sign in to the portal",
      for: "Signing in as",
    },
    email: {
      subject: "Your ANLYTICS sign-in link",
      greeting: "Hello,",
      body: "Use the link below to sign in to the ANLYTICS learning portal. It works once and expires in 15 minutes.",
      footer: "If you did not request this, you can ignore this email.",
    },
    denied: {
      title: "This module is not in your enrollment.",
      body: "If you believe this is a mistake, or you would like to add this module, contact us.",
    },
  },

  faq: { eyebrow: "FAQ", title: "Questions, answered." },

  finalCta: {
    consultingTitle: "Need dashboards, reporting automation or analytics training for your team?",
    consultingCta: "Book a consultation",
    coursesTitle: "Become the analyst your team relies on.",
    coursesCta: "Explore courses",
  },

  footer: {
    tagline: "Analytics consulting for companies and practical analytics training for professionals.",
    courses: "Courses",
    consulting: "Consulting",
    company: "Company",
    resources: "Resources",
    privacy: "Privacy",
    terms: "Terms",
    rights: "All rights reserved.",
    builtBy: "Built by Mursal Hajiyev and Alish Niftaliyev.",
    language: "Language",
    links: {
      allCourses: "All courses",
      corporateTraining: "Corporate training",
      dashboardBuilds: "Dashboard builds",
      reportingAutomation: "Reporting automation",
      analyticsAudit: "Analytics audit",
      bookConsultation: "Book a consultation",
      about: "About",
      contact: "Contact",
      studentHub: "Student Hub",
      portal: "Learning portal",
      journal: "The Analytics Journal",
    },
  },

  notFound: {
    eyebrow: "404",
    title: "This page has not been modeled yet.",
    body: "The link may be outdated, or the page may have moved.",
    home: "Back to the homepage",
    courses: "Browse courses",
  },

  legal: {
    updated: "Last updated",
    privacy: {
      title: "Privacy.",
      intro: "This notice explains what personal data ANLYTICS collects through this website and how it is used.",
      sections: [
        {
          h: "What we collect",
          p: "When you send a message, apply for a course, join a waitlist, share your availability or subscribe to the newsletter, we receive the details you enter: usually your name, email address and message. When you sign in to the learning portal, we process your email address to verify your enrollment.",
        },
        {
          h: "How we use it",
          p: "We use your details only to reply to you, to process applications and enrollments, to deliver course content you have access to, and to send the newsletter if you subscribed. We do not sell personal data.",
        },
        {
          h: "Cookies",
          p: "We use a cookie to remember your language preference and, for enrolled students, a secure session cookie to keep you signed in. We do not use advertising cookies.",
        },
        {
          h: "Service providers",
          p: "The website is hosted on Vercel. Content is managed in Sanity. Emails are delivered through an email provider. These providers process data on our behalf.",
        },
        {
          h: "Your rights",
          p: "You can ask us to access, correct or delete your personal data at any time by emailing us.",
        },
      ],
    },
    terms: {
      title: "Terms.",
      intro: "These terms apply to your use of the ANLYTICS website, courses and services.",
      sections: [
        {
          h: "Courses and access",
          p: "Course access is granted personally to the enrolled student after payment is confirmed. Sharing sign-in links, recordings or materials with others is not permitted.",
        },
        {
          h: "Consulting",
          p: "Consulting engagements are governed by the scope and terms agreed in writing before work begins.",
        },
        {
          h: "Content",
          p: "Course materials, recordings and website content belong to ANLYTICS unless stated otherwise. Illustrative dashboards on this website use sample data.",
        },
        {
          h: "Changes",
          p: "We may update these terms. The current version is always published on this page.",
        },
      ],
    },
  },
};

export type Dictionary = typeof enDict;
export const en: Dictionary = enDict;
