import { localeString, localeText, localeStringList, qaItem } from "./locale";
import { siteSettings } from "./siteSettings";
import { homepage } from "./homepage";
import { founder } from "./founder";
import { course } from "./course";
import { service } from "./service";
import { faqGroup } from "./faq";
import { resourcePost } from "./resource";
import { studentHub } from "./studentHub";
import { portalCatalog, portalEnrollments } from "./portal";
import { businessFunction, caseStudy, consultingPage, testimonial, titledText, trainingPage } from "./business";

export const schemaTypes = [
  localeString,
  localeText,
  localeStringList,
  qaItem,
  titledText,
  siteSettings,
  homepage,
  founder,
  course,
  service,
  businessFunction,
  consultingPage,
  trainingPage,
  caseStudy,
  testimonial,
  faqGroup,
  resourcePost,
  studentHub,
  portalCatalog,
  portalEnrollments,
];

/** Types edited as a single fixed document. */
export const SINGLETONS: Record<string, string> = {
  siteSettings: "siteSettings",
  homepage: "homepage",
  founder: "founder",
  consultingPage: "consultingPage",
  trainingPage: "trainingPage",
  studentHub: "studentHub",
  portalCatalog: "portal.catalog",
  portalEnrollments: "portal.enrollments",
};
