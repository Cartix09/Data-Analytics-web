import type { StructureResolver } from "sanity/structure";
import { SINGLETONS } from "./schemas";

type S = Parameters<StructureResolver>[0];

const single = (S: S, type: string, title: string) =>
  S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(SINGLETONS[type]).title(title));

const group = (S: S, id: string, title: string, items: ReturnType<S["listItem"]>[]) =>
  S.listItem().title(title).id(id).child(S.list().title(title).items(items));

/**
 * Studio sidebar, grouped the way the website is organised so an editor can
 * find a page by where it appears rather than by technical document type.
 * Singletons open straight into their form. The learning portal entries are
 * fixed private documents (ids containing a dot): enrollments and lesson
 * links never appear in the public API.
 */
export const structure: StructureResolver = (S) =>
  S.list()
    .title("ANLYTICS")
    .items([
      single(S, "homepage", "Homepage"),
      group(S, "consulting", "Consulting", [
        single(S, "consultingPage", "Consulting page"),
        S.documentTypeListItem("service").title("Services"),
        S.documentTypeListItem("businessFunction").title("Solutions by department"),
      ]),
      single(S, "trainingPage", "Corporate training page"),
      S.documentTypeListItem("course").title("Courses"),
      group(S, "proof", "Portfolio and client feedback", [
        S.documentTypeListItem("caseStudy").title("Case studies"),
        S.documentTypeListItem("testimonial").title("Testimonials"),
      ]),
      single(S, "founder", "About Alish"),
      S.documentTypeListItem("faqGroup").title("Frequently asked questions"),
      S.documentTypeListItem("resourcePost").title("Journal articles"),
      S.divider(),
      group(S, "students", "Students", [
        single(S, "studentHub", "Student hub links"),
        single(S, "portalEnrollments", "Portal enrollments (private)"),
        single(S, "portalCatalog", "Portal lessons and videos (private)"),
      ]),
      S.divider(),
      single(S, "siteSettings", "Contact details and links"),
    ]);
