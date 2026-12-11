import type { Enrollment, RawPortalCourse } from "./types";

/**
 * Development-only portal data (LEARN_DEMO=1, never in production).
 * Lets the full sign-in and access flow be exercised locally and in e2e
 * tests without touching the real Sanity dataset.
 */
export const demoCatalog: RawPortalCourse[] = [
  {
    slug: "power-bi-pl-300",
    title: { en: "Power BI Mastery", az: "Power BI Mastery" },
    summary: {
      en: "Modeling, DAX, dashboard design and PL-300 preparation.",
      az: "Modelləşdirmə, DAX, dashboard dizaynı və PL-300 hazırlığı.",
    },
    modules: [
      {
        slug: "week-1-foundations",
        title: { en: "Week 1: Foundations", az: "1-ci həftə: Əsaslar" },
        summary: { en: "Frame the question, map the data flow, set up the workspace.", az: "Sualı müəyyən edin, məlumat axınını xəritələyin, iş mühitini qurun." },
        lessons: [
          {
            slug: "welcome",
            title: { en: "Welcome to the cohort", az: "Qrupa xoş gəlmisiniz" },
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
            description: { en: "How the program runs and how to get the most from live sessions.", az: "Proqram necə keçir və canlı dərslərdən necə maksimum fayda götürmək olar." },
            minutes: 8,
          },
          {
            slug: "workspace-setup",
            title: { en: "Workspace setup", az: "İş mühitinin qurulması" },
            type: "reading",
            description: { en: "Install Power BI Desktop and connect the sample dataset.", az: "Power BI Desktop-u quraşdırın və nümunə məlumat dəstini qoşun." },
            minutes: 10,
            materials: [{ title: { en: "Setup checklist", az: "Quraşdırma siyahısı" }, url: "https://learn.microsoft.com/power-bi/fundamentals/desktop-get-the-desktop" }],
          },
        ],
      },
      {
        slug: "week-2-modeling",
        title: { en: "Week 2: Data modeling", az: "2-ci həftə: Məlumat modelləşdirməsi" },
        summary: { en: "Fact and dimension tables and relationships that hold up.", az: "Fakt və ölçü cədvəlləri, etibarlı əlaqələr." },
        lessons: [
          { slug: "star-schema", title: { en: "Star schema primer", az: "Ulduz sxeminə giriş" }, type: "video", minutes: 22 },
          { slug: "modeling-exercise", title: { en: "Exercise: model a messy export", az: "Tapşırıq: qarışıq ixracı modelləşdirin" }, type: "worksheet", minutes: 40 },
        ],
      },
      {
        slug: "week-3-dax",
        title: { en: "Week 3: DAX in depth", az: "3-cü həftə: DAX dərindən" },
        summary: { en: "Row context, filter context and CALCULATE.", az: "Sətir konteksti, süzgəc konteksti və CALCULATE." },
        lessons: [{ slug: "dax-fundamentals", title: { en: "DAX fundamentals", az: "DAX əsasları" }, type: "video", videoUrl: "https://vimeo.com/76979871", minutes: 28 }],
      },
    ],
  },
];

export const demoEnrollments: Enrollment[] = [
  { email: "student@example.com", name: "Demo Student", courseSlug: "power-bi-pl-300", modules: ["week-1-foundations", "week-2-modeling"], status: "active" },
  { email: "revoked@example.com", name: "Revoked Student", courseSlug: "power-bi-pl-300", modules: [], status: "revoked" },
];
