import type { StructureResolver } from "sanity/structure";
import { SINGLETONS } from "./schemas";

const single = (S: Parameters<StructureResolver>[0], type: string, title: string) =>
  S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(SINGLETONS[type]).title(title));

/**
 * Studio sidebar. Singletons open straight into their form. The two
 * "Learning portal" entries are fixed private documents (ids containing a
 * dot), so enrollments and lesson links never appear in the public API.
 */
export const structure: StructureResolver = (S) =>
  S.list()
    .title("ANLYTICS")
    .items([
      single(S, "homepage", "Homepage"),
      S.documentTypeListItem("course").title("Courses"),
      single(S, "consultingPage", "Consulting page"),
      S.documentTypeListItem("service").title("Consulting services"),
      S.documentTypeListItem("businessFunction").title("Solutions by department"),
      single(S, "trainingPage", "Corporate training page"),
      S.documentTypeListItem("caseStudy").title("Case studies"),
      S.documentTypeListItem("testimonial").title("Testimonials"),
      S.documentTypeListItem("faqGroup").title("FAQ"),
      single(S, "founder", "Founder profile"),
      S.documentTypeListItem("resourcePost").title("Journal articles"),
      S.divider(),
      single(S, "studentHub", "Student hub"),
      S.listItem()
        .title("Learning portal (private)")
        .id("portal")
        .child(
          S.list()
            .title("Learning portal (private)")
            .items([
              single(S, "portalEnrollments", "Enrollments"),
              single(S, "portalCatalog", "Course content and videos"),
            ])
        ),
      S.divider(),
      single(S, "siteSettings", "Site settings"),
    ]);
