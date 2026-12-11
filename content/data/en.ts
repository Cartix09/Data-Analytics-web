import type { ContentBundle } from "@/content/types";
import { LINKS, STUDENT_HUB_LINKS } from "./shared";

/**
 * English content collections. These are the fallback when Sanity has no
 * published document for a type, and the source used to seed Sanity.
 */
export const enContent: ContentBundle = {
  courses: [
    {
      slug: "power-bi-pl-300",
      title: "Power BI Mastery",
      eyebrow: "Cohort program · PL-300 aligned",
      outcome: "Build dashboards that earn a place in leadership reviews, and prepare for PL-300 along the way.",
      level: "Intermediate",
      format: "Cohort",
      audience: "Both",
      durationLabel: "8 weeks",
      topics: ["Power BI", "DAX", "Modeling", "Dashboards"],
      heroH1: "Power BI Mastery: dashboards that earn a place in leadership reviews.",
      heroSubhead:
        "An 8-week program in Power BI modeling, DAX and dashboard design, taught by an analyst who builds business reporting at P&G. Aligned with the PL-300 exam, designed for the job itself.",
      outcomes: [
        "Build a clean star schema from a messy export and explain why it matters.",
        "Write DAX measures that stay correct when filters and context change.",
        "Design dashboards that answer one specific business question end to end.",
        "Connect Power BI to SQL sources and schedule refresh with credentials handled correctly.",
        "Apply row-level security so each audience sees the right slice of data.",
        "Sit the PL-300 exam understanding why each answer is right.",
      ],
      audienceFor: [
        "Analysts and BI developers who want a structured, hands-on path through Power BI.",
        "Working professionals preparing for the Microsoft PL-300 exam.",
        "Finance, operations and supply professionals who want to own their reporting.",
        "Career changers building a portfolio with realistic datasets.",
      ],
      audienceNotFor: [
        "People looking for a quick certificate without doing the work.",
        "Engineers who want a deep dive into Fabric data engineering.",
        "Teams who want Excel-only training with no data modeling.",
      ],
      curriculum: [
        {
          week: 1,
          title: "Foundations and the analytics mindset",
          goals: [
            "Frame the business question before opening the tool.",
            "Map the data flow from source to dashboard.",
            "Set up a clean Power BI workspace.",
          ],
          deliverable: "A one-page brief for your capstone dashboard.",
        },
        {
          week: 2,
          title: "Data modeling and the star schema",
          goals: [
            "Design fact and dimension tables.",
            "Avoid the pitfalls of flat-table modeling.",
            "Build relationships that hold up under filters.",
          ],
          deliverable: "A modeled dataset ready for measures.",
        },
        {
          week: 3,
          title: "DAX in depth",
          goals: [
            "Understand row context and filter context.",
            "Write measures with CALCULATE confidently.",
            "Build reliable time intelligence patterns.",
          ],
          deliverable: "A reusable measures library.",
        },
        {
          week: 4,
          title: "Visual design for decisions",
          goals: [
            "Choose visuals that answer the question.",
            "Apply layout, hierarchy and density rules.",
            "Design for the device your audience actually uses.",
          ],
          deliverable: "A dashboard mockup reviewed by peers.",
        },
        {
          week: 5,
          title: "Connecting to real data",
          goals: [
            "Connect to SQL Server, Postgres and Excel sources.",
            "Set up scheduled refresh with managed credentials.",
            "Use parameters and dataflows to keep models tidy.",
          ],
          deliverable: "A dashboard refreshing from a live source.",
        },
        {
          week: 6,
          title: "Row-level security and deployment",
          goals: [
            "Configure row-level security for different audiences.",
            "Publish to a workspace and assign roles.",
            "Document the model for the next analyst.",
          ],
          deliverable: "A deployed, secured report.",
        },
        {
          week: 7,
          title: "Capstone build",
          goals: [
            "Bring the model, measures and visuals together.",
            "Iterate on a realistic business problem.",
            "Incorporate review feedback from the instructor.",
          ],
          deliverable: "Your capstone Power BI dashboard.",
        },
        {
          week: 8,
          title: "PL-300 preparation and next steps",
          goals: [
            "Map your skills to the PL-300 exam objectives.",
            "Practise with PL-300 style questions.",
            "Plan your next 90 days as an analyst.",
          ],
          deliverable: "A study plan and a portfolio-ready dashboard.",
        },
      ],
      capstone:
        "A complete Power BI dashboard built on a realistic business dataset: modeled, measured, secured and ready for a portfolio review.",
      cadence: [
        "Weekly live session with Alish (90 minutes).",
        "Recorded lessons released at the start of each week.",
        "Office hours every Friday for review and questions.",
        "A private cohort space for discussion and peer review.",
        "All live sessions recorded and available to the cohort.",
      ],
      prerequisites: [
        "Comfort with Excel formulas and pivot tables.",
        "Basic familiarity with business reporting concepts.",
        "A laptop running Power BI Desktop (Windows, or a Windows virtual machine on a Mac).",
      ],
      tools: ["Power BI Desktop", "SQL (read-only access provided)", "Excel"],
      pricingNote: "Cohort pricing is shared on application. Payment plans available.",
      differentiators: [
        { title: "Realistic datasets.", body: "Exercises use the kind of messy exports you meet at work, not tidy sample files." },
        { title: "Weekly review.", body: "Your work is reviewed by the instructor every week, not only at the end." },
        { title: "Automation included.", body: "Refresh, gateways and scheduling are covered. Many PL-300 courses skip them." },
        { title: "Built for the job.", body: "The capstone is a portfolio piece you can show to a hiring manager or your director." },
      ],
      faq: [
        {
          q: "Is the program aligned with the PL-300 exam?",
          a: "Yes. The curriculum covers every PL-300 exam objective and week 8 is dedicated to exam preparation. The focus is the work itself; exam readiness follows from it.",
        },
        {
          q: "Do I need prior Power BI experience?",
          a: "No. Comfort with Excel and willingness to learn data modeling are enough. We start with the foundations and move quickly into modeling and DAX.",
        },
        {
          q: "What if I miss a live session?",
          a: "All sessions are recorded and shared with the cohort within 24 hours. Office hours are recorded too.",
        },
        {
          q: "Can my employer pay for the course?",
          a: "Yes. After enrollment you receive an itemised invoice and a one-page program outline you can submit for reimbursement.",
        },
        {
          q: "Do I get a certificate?",
          a: "Yes. Completing the curriculum and submitting the capstone earns an ANLYTICS completion certificate.",
        },
        {
          q: "What hardware and software do I need?",
          a: "A laptop that runs Power BI Desktop: Windows, or a Mac with a Windows virtual machine such as Parallels. 16 GB of RAM is recommended for larger models.",
        },
        {
          q: "Is there a self-paced version?",
          a: "A self-paced version is planned. The cohort runs first so the curriculum can be refined with live student feedback.",
        },
        {
          q: "What is the refund policy?",
          a: "Full refund within 14 days of the cohort start if you have attended no more than the first live session. Details are shared at enrollment.",
        },
      ],
      published: true,
      available: true,
      featured: true,
      order: 1,
    },
    {
      slug: "sql-for-analysts",
      title: "SQL for Analysts",
      eyebrow: "Self-paced",
      outcome: "Pull, shape and validate the data you need yourself, without waiting on the data team.",
      level: "Beginner",
      format: "Self-paced",
      audience: "Both",
      durationLabel: "6 weeks, self-paced",
      topics: ["SQL", "Data modeling", "Analytics"],
      heroH1: "SQL for Analysts: get the data you need, when you need it.",
      heroSubhead:
        "A practical SQL course built around analyst workflows: query, shape and validate data without filing a ticket.",
      outcomes: [
        "Read and write SQL against realistic analytical schemas.",
        "Use joins, window functions and CTEs with confidence.",
        "Validate the data you pull before you rely on it.",
        "Translate ambiguous business questions into SQL.",
      ],
      audienceFor: [
        "Analysts who are tired of waiting on the data team.",
        "Power BI and Tableau users who want to own their queries.",
        "Operations and finance professionals who want self-service data access.",
      ],
      audienceNotFor: [
        "Database administrators looking for performance tuning.",
        "Engineers building production data pipelines.",
      ],
      curriculum: [],
      capstone:
        "A query pack written against a sample warehouse, using joins, CTEs and window functions, validated end to end.",
      cadence: [
        "All lessons available from the start.",
        "Monthly group office hours with the instructor.",
        "Lifetime access to course materials.",
      ],
      prerequisites: ["Comfort with spreadsheets.", "No prior SQL required."],
      tools: ["Postgres or SQL Server (sandbox provided)"],
      pricingNote: "Pricing will be announced when enrollment opens.",
      differentiators: [],
      faq: [],
      published: true,
      available: false,
      featured: true,
      order: 2,
    },
    {
      slug: "python-for-analysts",
      title: "Python for Analysts",
      eyebrow: "Self-paced",
      outcome: "Automate the work you keep repeating, without becoming a software engineer.",
      level: "Intermediate",
      format: "Self-paced",
      audience: "Both",
      durationLabel: "6 weeks, self-paced",
      topics: ["Python", "pandas", "Automation"],
      heroH1: "Python for Analysts: automate the work you keep repeating.",
      heroSubhead:
        "A focused Python course for analysts: pandas, scripts, scheduled jobs and just enough engineering to make reporting run on its own.",
      outcomes: [
        "Read and write Python comfortably for data work.",
        "Use pandas to clean, reshape and validate datasets.",
        "Schedule scripts that produce reports automatically.",
        "Connect Python to SQL, Excel and Power BI sources.",
      ],
      audienceFor: [
        "Analysts who use Excel and Power BI and want to automate repetitive steps.",
        "Data analysts moving toward analytics engineering.",
      ],
      audienceNotFor: ["Experienced software engineers.", "Beginners with no spreadsheet experience."],
      curriculum: [],
      capstone:
        "An end-to-end automation: a Python script that reads from SQL, transforms data with pandas and delivers a refreshed report on a schedule.",
      cadence: ["All lessons available from the start.", "Monthly group office hours with the instructor."],
      prerequisites: ["Comfort with Excel and basic data work.", "No prior Python required."],
      tools: ["Python 3", "pandas", "Jupyter or VS Code"],
      pricingNote: "Pricing will be announced when enrollment opens.",
      differentiators: [],
      faq: [],
      published: true,
      available: false,
      order: 3,
    },
    {
      slug: "dashboard-design-studio",
      title: "Dashboard Design Studio",
      eyebrow: "Workshop",
      outcome: "Dashboards designed around the decision, not the demo.",
      level: "Intermediate",
      format: "Cohort",
      audience: "Both",
      durationLabel: "3-week workshop",
      topics: ["Dashboard design", "Visualization"],
      heroH1: "Dashboard Design Studio: design for the decision, not the demo.",
      heroSubhead:
        "A focused workshop on layout, visual hierarchy and the design choices that turn a report into a decision tool.",
      outcomes: [
        "Apply layout, hierarchy and density rules with confidence.",
        "Choose the right chart for each question.",
        "Critique and redesign existing dashboards.",
      ],
      audienceFor: [
        "Analysts who can build dashboards and want them to read better.",
        "BI developers who want leadership to actually use their dashboards.",
      ],
      audienceNotFor: [],
      curriculum: [],
      capstone: "A redesigned dashboard from your own work, reviewed in a final critique session.",
      cadence: ["Three weekly live workshops.", "Critique sessions with the instructor and peers."],
      prerequisites: ["Comfortable building basic Power BI or Tableau dashboards."],
      tools: ["Power BI or Tableau"],
      pricingNote: "Pricing will be announced when enrollment opens.",
      differentiators: [],
      faq: [],
      published: true,
      available: false,
      order: 4,
    },
    {
      slug: "reporting-automation",
      title: "Reporting Automation",
      eyebrow: "Self-paced",
      outcome: "Replace the manual Monday report with a process that runs on its own.",
      level: "Intermediate",
      format: "Self-paced",
      audience: "Both",
      durationLabel: "4 weeks, self-paced",
      topics: ["Automation", "Power BI", "Power Automate", "Python"],
      heroH1: "Reporting Automation: from the manual Monday report to a scheduled refresh.",
      heroSubhead:
        "A practical course on turning recurring reports into scheduled pipelines, with the audit trail finance and compliance teams need.",
      outcomes: [
        "Identify which reports to automate first.",
        "Combine Power BI, Power Automate and Python where each fits best.",
        "Build a refresh schedule with proper credential and error handling.",
        "Document the pipeline so the next analyst can maintain it.",
      ],
      audienceFor: [
        "Analysts who spend hours every week assembling the same report.",
        "Finance and operations teams who want reporting to run on its own.",
      ],
      audienceNotFor: ["Data engineers building production ETL platforms."],
      curriculum: [],
      capstone: "An automated reporting pipeline delivered end to end, with documentation.",
      cadence: ["All lessons available from the start.", "Monthly office hours."],
      prerequisites: ["Comfort with Power BI or basic SQL."],
      tools: ["Power BI", "Power Automate", "Python (optional)"],
      pricingNote: "Pricing will be announced when enrollment opens.",
      differentiators: [],
      faq: [],
      published: true,
      available: false,
      featured: true,
      order: 5,
    },
    {
      slug: "corporate-analytics-training",
      title: "Corporate Analytics Training",
      eyebrow: "For teams",
      outcome: "Upskill your team in the tools they already use, with a curriculum mapped to your data.",
      level: "Beginner",
      format: "Hybrid",
      audience: "B2B",
      durationLabel: "Custom, 4 to 12 weeks",
      topics: ["Power BI", "SQL", "Reporting", "Workshops"],
      heroH1: "Corporate Analytics Training: designed for your team and your data.",
      heroSubhead:
        "Power BI, SQL and reporting workflows taught against your own data, on your schedule, with clear team outcomes.",
      outcomes: [
        "A consistent analytics baseline across the team.",
        "Hands-on training using your own datasets.",
        "Documented patterns your team can reuse after the program.",
      ],
      audienceFor: [
        "Heads of data, analytics, finance and operations.",
        "BI managers building or growing an analytics team.",
      ],
      audienceNotFor: ["Individual learners. See the public courses instead."],
      curriculum: [],
      capstone: "A dashboard or reporting workflow built by the team against your own data.",
      cadence: [
        "On-site, remote or hybrid sessions.",
        "Group size matched to your team.",
        "Curriculum scoped during a discovery call.",
      ],
      prerequisites: ["Agreed during scoping."],
      tools: ["Power BI", "SQL", "Excel", "Python (optional)"],
      pricingNote: "Scoped per engagement. Book a consultation to discuss.",
      differentiators: [],
      faq: [],
      published: true,
      available: true,
      order: 6,
    },
  ],

  services: [
    {
      slug: "dashboard-builds",
      title: "Dashboard Builds",
      summary: "Power BI dashboards designed around the decision your leadership needs to make.",
      outcomes: [
        "A dashboard leadership actually uses in reviews.",
        "A clean semantic model your team can extend.",
        "Documentation the next analyst can follow.",
      ],
      deliverables: [
        "Discovery and decision-mapping workshop.",
        "Star-schema data model.",
        "Production dashboard with row-level security.",
        "Handover documentation and 30 days of support.",
      ],
      icon: "chart",
    },
    {
      slug: "reporting-automation",
      title: "Reporting Automation",
      summary: "Manual, recurring reports turned into scheduled pipelines with an audit trail.",
      outcomes: [
        "Hours of weekly assembly time returned to the team.",
        "Reports that refresh on a schedule, not on a deadline.",
        "An audit trail finance and compliance teams can trust.",
      ],
      deliverables: [
        "Audit of the current reporting workflow.",
        "Automation in Power BI, Power Automate or Python, whichever fits.",
        "Scheduled refresh with credential and error handling.",
        "An operating runbook for your team.",
      ],
      icon: "gear",
    },
    {
      slug: "analytics-audit",
      title: "Analytics Audit",
      summary: "A clear map of your reporting stack and a prioritised plan, before you spend on more tools.",
      outcomes: [
        "A clear picture of your current reporting stack.",
        "A prioritised list of what to fix and what to retire.",
        "An honest view on whether you need more tools or fewer.",
      ],
      deliverables: [
        "Stakeholder interviews and report inventory.",
        "Findings report with prioritised recommendations.",
        "Roadmap with effort, risk and impact estimates.",
        "Optional follow-on engagement to implement it.",
      ],
      icon: "search",
    },
    {
      slug: "corporate-training",
      title: "Corporate Training",
      summary: "Power BI, SQL and reporting workflows taught against your own data, on your schedule.",
      outcomes: [
        "A consistent analytics baseline across the team.",
        "Hands-on training mapped to your datasets.",
        "Patterns and templates your team will reuse.",
      ],
      deliverables: [
        "Scoping call to agree the curriculum.",
        "Custom workshop track (4 to 12 weeks).",
        "A capstone delivered by the team.",
        "Optional ongoing office hours.",
      ],
      icon: "team",
    },
  ],

  engagementModels: [
    {
      title: "Fixed-scope project",
      body: "One defined deliverable, such as a dashboard, an automated report or an audit. Clear scope, fixed price, fixed timeline.",
    },
    {
      title: "Monthly retainer",
      body: "Ongoing analytics support for teams without a senior analyst in-house. Weekly priorities, monthly deliverables.",
    },
    {
      title: "Training engagement",
      body: "A structured Power BI, SQL or reporting program for your team, taught against your own data.",
    },
  ],

  stacks: ["Power BI", "SQL Server", "Postgres", "Snowflake", "BigQuery", "Excel", "Power Automate", "Python", "Azure"],

  method: [
    {
      number: "01",
      title: "Audit",
      body: "Map the data, the reports and the decisions they support. Name what is broken before building anything.",
    },
    {
      number: "02",
      title: "Model",
      body: "Design the semantic layer first: clean star schemas, well-named measures and one source of truth.",
    },
    {
      number: "03",
      title: "Build",
      body: "Build dashboards around the decision, not the data. Every visual answers a question.",
    },
    {
      number: "04",
      title: "Automate",
      body: "Schedule refreshes and checks so analysts spend their time on analysis, not assembly.",
    },
  ],

  founder: {
    name: "Alish Niftaliyev",
    shortRole: "Expert Data Analyst at Procter & Gamble · PL-300 Instructor & Mentor",
    linkedin: LINKS.founderLinkedin,
    bioParagraphs: [
      "Alish Niftaliyev is an Expert Data Analyst and Demand Planner at Procter & Gamble, where he builds dashboards and reporting workflows for one of the world's largest consumer goods companies. He works in Power BI, SQL and Python every day: modeling supply data, automating recurring reports and turning spreadsheets into decisions.",
      "Outside P&G, Alish is a PL-300 instructor and mentor. His teaching draws on his doctoral research into data warehouse technologies and large-scale data collection, the foundations that make dashboards reliable. ANLYTICS brings that work together: a place to learn analytics the way it is practised, and a consultancy that delivers dashboards and reporting for teams who want them done properly.",
    ],
    credentials: [
      "Expert Data Analyst and Demand Planner, Procter & Gamble",
      "PL-300 (Power BI Data Analyst Associate) instructor and mentor",
      "Daily stack: Power BI, SQL, Python",
      "Doctoral research: data warehouse technologies and data collection systems",
      "Focus: dashboards, reporting automation, demand planning, business reporting",
    ],
    beliefs: [
      { title: "Decisions over decoration.", body: "A dashboard that does not change a decision is just a slide." },
      { title: "Models before visuals.", body: "A clean semantic layer beats a clever chart every time." },
      { title: "Automation is hygiene.", body: "Manual reports are a recurring cost for the team that runs them." },
      {
        title: "Be specific.",
        body: "\"Increased revenue\" is marketing. \"Reduced weekly forecast variance from 12% to 4%\" is analytics.",
      },
      { title: "Teach what we use.", body: "We only teach techniques we apply in real business reporting." },
    ],
    quote:
      "The dashboards we build at work are decisions in disguise. Teaching is the same craft: practical, well modeled and ready for Monday morning.",
  },

  faq: {
    home: [
      {
        q: "Who is ANLYTICS for?",
        a: "Two groups. Companies that need dashboards built, reporting automated, analytics audited or a team trained in Power BI. And professionals in analytics, finance, operations or supply who want practical Power BI, SQL and Python training.",
      },
      {
        q: "Can you train our analytics team internally?",
        a: "Yes. Corporate training is scoped per team: the curriculum maps to your datasets, your reporting cadence and the decisions your leadership needs to make. Book a consultation and we will outline a program.",
      },
      {
        q: "Who teaches the courses?",
        a: "Alish Niftaliyev, Expert Data Analyst at Procter & Gamble and PL-300 instructor. Every course uses techniques applied in real business reporting.",
      },
      {
        q: "Do I get a certificate?",
        a: "Cohort programs include a completion certificate once you finish the curriculum and capstone. Self-paced courses include a certificate after the final lesson.",
      },
      {
        q: "Are courses cohort-based or self-paced?",
        a: "Both. Power BI Mastery runs as a cohort with live sessions and a set start date. SQL and Python for Analysts are self-paced.",
      },
      {
        q: "How do enrolled students access lessons?",
        a: "Enrolled students sign in to the learning portal with a secure link sent to their email and see the modules included in their enrollment. Live sessions and assignments run through Microsoft Teams and Google Classroom.",
      },
    ],
    consulting: [
      {
        q: "How long does a typical engagement take?",
        a: "Dashboard builds usually take 4 to 8 weeks, reporting automation 3 to 6 weeks and audits 2 to 3 weeks. Retainers run monthly.",
      },
      {
        q: "Do you sign NDAs?",
        a: "Yes. For projects involving sensitive data, reports or internal processes, we can sign an NDA before reviewing any material.",
      },
      {
        q: "Remote or on-site?",
        a: "Remote first. On-site sessions are available for kickoff workshops and training when they add real value.",
      },
      {
        q: "How is billing handled?",
        a: "Work is scoped first, then priced by size, urgency and complexity. Billing is by invoice or bank transfer after the scope is agreed.",
      },
      {
        q: "What if our data is messy?",
        a: "It usually is. Every engagement starts with an audit: we expect the data to need work and plan for it.",
      },
      {
        q: "Can you train our team alongside the build?",
        a: "Yes. Most engagements include a handover and documentation. Full corporate training is scoped separately.",
      },
    ],
  },

  resources: {
    categories: [
      { slug: "power-bi", label: "Power BI", description: "Modeling, DAX, dashboards." },
      { slug: "sql", label: "SQL", description: "Queries, joins, validation." },
      { slug: "python", label: "Python", description: "pandas, automation, scripts." },
      { slug: "design", label: "Dashboard design", description: "Layout, hierarchy, density." },
      { slug: "automation", label: "Automation", description: "Refresh, schedules, pipelines." },
      { slug: "career", label: "Career", description: "PL-300, portfolios, interviews." },
    ],
    posts: [
      {
        title: "A practical guide to the PL-300 exam",
        category: "career",
        description: "What the exam covers, where it overlaps with day-to-day reporting work, and where it does not.",
        status: "coming-soon",
      },
      {
        title: "DAX measures that stay correct: a pattern library",
        category: "power-bi",
        description: "The DAX patterns that hold up under filter context, time intelligence and edge cases.",
        status: "coming-soon",
      },
      {
        title: "Retiring the manual Monday report",
        category: "automation",
        description: "A before-and-after walkthrough of turning a weekly report into a scheduled pipeline.",
        status: "coming-soon",
      },
      {
        title: "Star schemas for busy analysts",
        category: "power-bi",
        description: "A short primer on fact tables, dimension tables and the pitfalls of flat data.",
        status: "coming-soon",
      },
      {
        title: "Four SQL window functions you will actually use",
        category: "sql",
        description: "ROW_NUMBER, RANK, LAG and SUM OVER, with the analyst problems each one solves.",
        status: "coming-soon",
      },
      {
        title: "Designing dashboards for the decision",
        category: "design",
        description: "A short framework for layout, hierarchy and density when the audience is a busy executive.",
        status: "coming-soon",
      },
    ],
  },

  studentHub: {
    googleClassroomUrl: STUDENT_HUB_LINKS.googleClassroomUrl,
    teamsSessions: [
      { day: "Saturday 12:00", label: "Weekly live session", url: STUDENT_HUB_LINKS.teams[0] },
      { day: "Sunday 12:00", label: "Weekly live session", url: STUDENT_HUB_LINKS.teams[1] },
      { day: "Tuesday 19:00", label: "Weekly live session", url: STUDENT_HUB_LINKS.teams[2] },
    ],
    availabilitySlots: [
      "Monday evening",
      "Tuesday evening",
      "Wednesday evening",
      "Thursday evening",
      "Friday evening",
      "Saturday 12:00",
      "Sunday 12:00",
    ],
    materials: [
      {
        title: "Power BI setup guide",
        description: "Install Power BI Desktop, sign in and connect your first sample dataset.",
        url: STUDENT_HUB_LINKS.materials[0],
        tag: "Setup",
      },
      {
        title: "PL-300 study checklist",
        description: "Every PL-300 exam objective mapped to a practical skill and the week you build it.",
        url: STUDENT_HUB_LINKS.materials[1],
        tag: "Exam prep",
      },
      {
        title: "Dashboard design checklist",
        description: "Layout, hierarchy and density: the small choices that turn a report into a decision tool.",
        url: STUDENT_HUB_LINKS.materials[2],
        tag: "Design",
      },
    ],
  },
};
