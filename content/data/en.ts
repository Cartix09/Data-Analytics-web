import type { ContentBundle } from "@/content/types";
import { LINKS, STUDENT_HUB_LINKS } from "./shared";

/**
 * English content collections. These are the fallback when the database has
 * no published section for a type, and the source used to seed the database
 * (pnpm db:seed).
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
  ],

  services: [
    {
      slug: "bi-dashboards",
      title: "Business Intelligence and Dashboards",
      summary: "Power BI dashboards and executive reporting that give management one consistent view of performance.",
      problems: [
        "Management reviews start with debating whose numbers are right.",
        "Existing dashboards are slow, cluttered or rarely opened.",
        "Each department tracks its KPIs in a different file.",
      ],
      outcomes: [
        "One trusted view of performance for leadership reviews.",
        "Consistent KPI definitions across departments.",
        "Dashboards your team can extend without starting over.",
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
      summary: "Recurring Excel reporting replaced with scheduled refreshes, so the team reviews numbers instead of assembling them.",
      problems: [
        "Analysts spend part of every week exporting, pasting and reconciling.",
        "Reports arrive late, or with errors, when one person is away.",
        "Several sources are combined by hand before anyone can read them.",
      ],
      outcomes: [
        "Less time spent preparing recurring reports.",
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
      slug: "financial-commercial",
      title: "Financial and Commercial Analytics",
      summary: "Budget, profitability and sales reporting that shows where the business is ahead of plan and where it is not.",
      problems: [
        "Budget versus actual is rebuilt by hand every month.",
        "Profitability by product, customer or channel is hard to see.",
        "Sales targets and actuals live in separate systems.",
      ],
      outcomes: [
        "Monthly budget versus actual without manual consolidation.",
        "Clear revenue and margin views by product, customer and region.",
        "Sales performance tracked against targets in one place.",
      ],
      deliverables: [
        "Financial performance dashboard with budget versus actual.",
        "Revenue and profitability analysis by product, customer and channel.",
        "Sales performance reporting against targets.",
        "KPI definitions agreed with finance.",
      ],
      icon: "finance",
    },
    {
      slug: "supply-chain-operations",
      title: "Supply Chain and Operational Analytics",
      summary: "Inventory, demand and delivery reporting built on day-to-day demand planning experience.",
      problems: [
        "Stock levels, forecasts and deliveries are tracked in separate spreadsheets.",
        "Forecast accuracy is discussed but not measured consistently.",
        "Service problems surface after customers notice them.",
      ],
      outcomes: [
        "Inventory and service levels visible in one place.",
        "Forecast accuracy measured the same way every cycle.",
        "Earlier warning on stock risks and late deliveries.",
      ],
      deliverables: [
        "Inventory and stock availability monitoring.",
        "Demand planning and forecast accuracy reporting.",
        "Delivery and logistics performance dashboard.",
        "Operational efficiency KPIs agreed with the operations team.",
      ],
      icon: "supply",
    },
    {
      slug: "analytics-advisory",
      title: "Data Modelling and Analytics Advisory",
      summary: "An independent review of your reporting environment and a practical plan, before you spend on more tools.",
      problems: [
        "Power BI reports are slow, fragile or hard to change.",
        "Nobody is sure which dataset is the source of truth.",
        "New tools are being considered without a clear reason.",
      ],
      outcomes: [
        "A clear picture of your current reporting environment.",
        "A prioritised list of what to fix and what to retire.",
        "An honest view on whether you need more tools or fewer.",
      ],
      deliverables: [
        "Reporting audit with stakeholder interviews and report inventory.",
        "Power BI semantic model and data quality assessment.",
        "Analytics architecture recommendations.",
        "Roadmap with effort, risk and impact estimates.",
      ],
      icon: "search",
    },
    {
      slug: "corporate-training",
      title: "Corporate Training",
      summary: "Power BI and analytics training for business teams, built around your own workflows and scenarios.",
      problems: [
        "The team relies on one or two people for every report.",
        "Skills vary widely, so each department builds reports differently.",
        "Past training used generic examples nobody could apply.",
      ],
      outcomes: [
        "A consistent analytics baseline across the team.",
        "Less dependence on external consultants.",
        "Patterns and templates your team will reuse.",
      ],
      deliverables: [
        "Scoping call to agree the curriculum.",
        "Custom workshop track (4 to 12 weeks).",
        "Department-specific workshops on your scenarios.",
        "A capstone delivered by the team.",
      ],
      icon: "team",
    },
  ],

  problems: [
    {
      title: "Reports take days to prepare",
      body: "Recurring reports are assembled by hand from several exports, so numbers arrive late and little time is left to analyse them.",
    },
    {
      title: "Departments report different numbers",
      body: "Finance, sales and operations calculate KPIs in their own way, and meetings start with reconciling instead of deciding.",
    },
    {
      title: "No single view of performance",
      body: "Results are spread across files and systems, so management cannot see the whole business in one place.",
    },
    {
      title: "Planning lives in spreadsheets",
      body: "Forecasts and budgets sit in fragile workbooks that only one person fully understands.",
    },
    {
      title: "Dashboards nobody opens",
      body: "Reports were built around the data that was available rather than the decisions people need to make.",
    },
    {
      title: "Reporting depends on one person",
      body: "Knowledge sits with a single analyst or contractor, which makes every change slow and risky.",
    },
  ],

  functions: [
    {
      key: "executive",
      label: "Executive Management",
      question: "How is the business performing against plan, and where do we need to act?",
      challenges: [
        "Each department sends performance data in a different format.",
        "Monthly reviews spend their time reconciling numbers.",
        "No single view connects revenue, cost and service levels.",
      ],
      solutions: [
        "One executive dashboard built on agreed company KPIs.",
        "An automated monthly management pack.",
        "Drill-down from company level to region and business unit.",
      ],
      deliverables: ["Executive KPI dashboard", "Management reporting pack", "KPI definitions document"],
      services: ["bi-dashboards", "reporting-automation"],
    },
    {
      key: "finance",
      label: "Finance",
      question: "Are we on budget, and what is driving cost and profitability?",
      challenges: [
        "Budget versus actual is consolidated by hand every month.",
        "Cost categories are coded differently across entities.",
        "Cash and receivables are reviewed too late to act.",
      ],
      solutions: [
        "Budget variance and operating expense dashboards.",
        "Automated month-end reporting from finance systems.",
        "Profitability views by product, customer and channel.",
      ],
      deliverables: ["Budget versus actual dashboard", "Operating expense analysis", "Cash and receivables monitoring"],
      services: ["financial-commercial", "reporting-automation"],
    },
    {
      key: "sales",
      label: "Sales and Commercial",
      question: "Are we hitting targets, and which products, regions and customers drive growth?",
      challenges: [
        "Targets and actuals sit in separate systems.",
        "Regions are compared in static spreadsheets.",
        "Product and customer profitability is hard to see.",
      ],
      solutions: [
        "A sales performance dashboard tracked against targets.",
        "Regional and channel comparisons with drill-down.",
        "Product and customer performance analysis.",
      ],
      deliverables: ["Sales target tracking", "Regional performance report", "Product and customer analysis"],
      services: ["financial-commercial", "bi-dashboards"],
    },
    {
      key: "supply",
      label: "Supply Chain",
      question: "Do we have the right stock in the right place, and how accurate are our forecasts?",
      challenges: [
        "Inventory, forecast and delivery data live in separate files.",
        "Forecast accuracy is measured differently each cycle.",
        "Stock risks are spotted after service has already slipped.",
      ],
      solutions: [
        "Inventory and stock cover monitoring.",
        "Forecast accuracy tracking by product and site.",
        "Delivery performance reporting with early warnings.",
      ],
      deliverables: ["Inventory dashboard", "Forecast accuracy report", "Delivery performance view"],
      services: ["supply-chain-operations", "reporting-automation"],
    },
    {
      key: "operations",
      label: "Operations",
      question: "Where are we losing time and cost in day-to-day operations?",
      challenges: [
        "Operational KPIs are collected by hand from each site.",
        "Delays are noticed only at month end.",
        "Sites measure throughput and cycle time differently.",
      ],
      solutions: [
        "Site-level operational dashboards with shared definitions.",
        "On-time and cycle time tracking.",
        "Cost per order and efficiency analysis.",
      ],
      deliverables: ["Operations KPI dashboard", "Site comparison report", "Efficiency analysis"],
      services: ["supply-chain-operations", "bi-dashboards"],
    },
    {
      key: "bi",
      label: "Business Intelligence",
      question: "Is our BI environment reliable, and does the business trust it?",
      challenges: [
        "Scheduled refreshes fail without anyone noticing.",
        "Several versions of the same dataset are in use.",
        "Reports are slow and difficult to change.",
      ],
      solutions: [
        "A reporting audit and semantic model review.",
        "Data quality checks on key sources.",
        "Refresh monitoring and governance practices.",
      ],
      deliverables: ["Reporting audit", "Semantic model redesign", "Data quality monitoring"],
      services: ["analytics-advisory", "reporting-automation"],
    },
    {
      key: "training",
      label: "Corporate Training",
      question: "Can our teams build and maintain their own reporting?",
      challenges: [
        "Reporting depends on one or two specialists.",
        "Skills differ widely between departments.",
        "Generic courses did not carry over into daily work.",
      ],
      solutions: [
        "Power BI training built on your own workflows.",
        "Department-specific workshops.",
        "Templates and standards the team keeps using.",
      ],
      deliverables: ["Custom training program", "Team capstone project", "Reusable report templates"],
      services: ["corporate-training"],
    },
  ],

  engagementModels: [
    {
      title: "Fixed-scope project",
      body: "One defined deliverable, such as a dashboard, an automated report or an audit. Clear scope, fixed price, fixed timeline.",
      bestFor: "A specific dashboard, report or review with a clear end point.",
    },
    {
      title: "Monthly retainer",
      body: "Ongoing analytics support for teams without a senior analyst in-house. Weekly priorities, monthly deliverables.",
      bestFor: "Companies that need steady analytics capacity without a full-time hire.",
    },
    {
      title: "Training engagement",
      body: "A structured Power BI, SQL or reporting program for your team, taught against your own data.",
      bestFor: "Teams building their own reporting capability.",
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
      "Outside P&G, Alish is a PL-300 instructor and mentor. His teaching draws on his doctoral research into data warehouse technologies and large-scale data collection, the foundations that make dashboards reliable. ANLYTICS brings that work together: a consultancy that delivers dashboards and reporting for teams who want them done properly, and a place to learn analytics the way it is practised.",
    ],
    credentials: [
      "Expert Data Analyst and Demand Planner, Procter & Gamble",
      "PL-300 (Power BI Data Analyst Associate) instructor and mentor",
      "Daily stack: Power BI, SQL, Python",
      "Doctoral research: data warehouse technologies and data collection systems",
      "Focus: dashboards, reporting automation, demand planning, business reporting",
    ],
    qualifications: [],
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

  training: {
    benefits: [
      {
        title: "Stronger Power BI skills across the team",
        body: "Business users learn to build and maintain the reports they rely on, not only to read them.",
      },
      {
        title: "Reporting capability in-house",
        body: "Your team can answer new questions without waiting for an external project.",
      },
      {
        title: "Less dependence on consultants",
        body: "Routine changes and new reports stay in-house, and outside help is kept for the work that needs it.",
      },
      {
        title: "Standard analytics workflows",
        body: "Shared modelling patterns, naming and templates keep reports consistent across departments.",
      },
      {
        title: "Training on your own scenarios",
        body: "Exercises follow your business processes and, where your policies allow, your own data.",
      },
    ],
    topics: [
      { title: "Power BI for business teams", body: "Data preparation, modelling, DAX measures and report design, at the depth each role needs." },
      { title: "SQL and Python where they fit", body: "Querying and automation for analysts who work with databases and recurring data tasks." },
      { title: "Training on your workflows", body: "Sessions built around a reporting process your team runs today, from source data to the finished report." },
      { title: "Department workshops", body: "Focused sessions for finance, sales, supply chain or operations teams on the reports they use." },
    ],
    formats: [
      { title: "Remote, in person or hybrid", body: "Live sessions planned around the team's working week." },
      { title: "4 to 12 week tracks", body: "A structured program with weekly practice, scoped to the team's starting level." },
      { title: "A capstone on real work", body: "The team finishes by building a dashboard or reporting workflow it will keep using." },
      { title: "Optional office hours", body: "Follow-up support while the team applies what it learned." },
    ],
    steps: [
      { number: "01", title: "Scope", body: "A call with the team lead to agree goals, roles, tools and starting level." },
      { number: "02", title: "Design", body: "A curriculum built around your workflows, with exercises on your scenarios." },
      { number: "03", title: "Deliver", body: "Live sessions with hands-on practice and weekly assignments." },
      { number: "04", title: "Embed", body: "A team capstone, templates and documentation so the skills stay in use." },
    ],
  },

  caseStudies: [],
  testimonials: [],

  faq: {
    home: [
      {
        q: "What does ANLYTICS do?",
        a: "ANLYTICS is an analytics consultancy. We build Power BI dashboards, automate recurring reporting, review existing BI environments and train business teams. We also run professional courses for individual analysts.",
      },
      {
        q: "Who is ANLYTICS for?",
        a: "Mainly companies: SMEs without an internal analytics team, and larger organisations that need extra analytics expertise for a specific project. Individual professionals can join our Power BI, SQL and Python courses.",
      },
      {
        q: "How does a project start?",
        a: "With a short call about the problem you want to solve. We then propose a scope, a timeline and a price before any work begins.",
      },
      {
        q: "Can you train our analytics team internally?",
        a: "Yes. Corporate training is scoped per team: the curriculum maps to your workflows, your reporting cadence and the decisions your leadership needs to make. See corporate training for the details.",
      },
      {
        q: "Who teaches the courses?",
        a: "Alish Niftaliyev, Expert Data Analyst at Procter & Gamble and PL-300 instructor. Every course uses techniques applied in real business reporting.",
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
      {
        q: "What do you need from us to get started?",
        a: "A short description of the problem, a sample of the reports or data involved and one contact person on your side. We can sign an NDA before you share anything.",
      },
    ],
    training: [
      {
        q: "Can the training use our own data?",
        a: "Yes, where your data policies allow it. Otherwise we prepare realistic sample data that mirrors your processes.",
      },
      {
        q: "Who is the training for?",
        a: "Business teams in finance, sales, supply chain, operations and HR, as well as analysts and BI teams. The curriculum is set to each group's starting level.",
      },
      {
        q: "How long does a program take?",
        a: "Most programs run 4 to 12 weeks, depending on the scope agreed in the first call.",
      },
      {
        q: "Is it the same as the public courses?",
        a: "No. Public courses are for individuals. Corporate training is designed for one company, with its own curriculum, schedule and scenarios.",
      },
      {
        q: "Remote or on-site?",
        a: "Remote, on-site or hybrid, depending on where the team works and what suits them.",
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
