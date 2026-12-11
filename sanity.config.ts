import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { defineDocuments, defineLocations, presentationTool } from "sanity/presentation";
import { schemaTypes, SINGLETONS } from "./studio/schemas";
import { structure } from "./studio/structure";
import { apiVersion, dataset, projectId, studioBasePath } from "./studio/env";

const singletonTypes = new Set(Object.keys(SINGLETONS));
const singletonActions = new Set(["publish", "discardChanges", "restore"]);

export default defineConfig({
  name: "anlytics",
  title: "ANLYTICS",
  basePath: studioBasePath,
  projectId,
  dataset,
  schema: {
    types: schemaTypes,
    // Singletons (incl. the private portal documents) cannot be created
    // from the global "new document" menu, only opened from the sidebar.
    templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },
  document: {
    actions: (input, context) =>
      singletonTypes.has(context.schemaType) ? input.filter(({ action }) => action && singletonActions.has(action)) : input,
  },
  plugins: [
    structureTool({ structure }),
    /* Live preview: shows the website beside the form, with unpublished
       changes, and lets editors click any text to jump to its field. Needs
       SANITY_API_READ_TOKEN on the website (see docs/SETUP.md). */
    presentationTool({
      title: "Live preview",
      previewUrl: { initial: "/", previewMode: { enable: "/api/draft-mode/enable", disable: "/api/draft-mode/disable" } },
      resolve: {
        mainDocuments: defineDocuments([
          { route: "/", filter: `_id == "homepage"` },
          { route: "/consulting", filter: `_id == "consultingPage"` },
          { route: "/corporate-training", filter: `_id == "trainingPage"` },
          { route: "/about", filter: `_id == "founder"` },
          { route: "/courses/:slug", filter: `_type == "course" && slug.current == $slug` },
        ]),
        locations: {
          homepage: defineLocations({ locations: [{ title: "Homepage", href: "/" }] }),
          consultingPage: defineLocations({ locations: [{ title: "Consulting", href: "/consulting" }] }),
          trainingPage: defineLocations({ locations: [{ title: "Corporate training", href: "/corporate-training" }] }),
          founder: defineLocations({ locations: [{ title: "About", href: "/about" }] }),
          service: defineLocations({ locations: [{ title: "Consulting", href: "/consulting#services" }] }),
          businessFunction: defineLocations({ locations: [{ title: "Consulting", href: "/consulting#solutions" }] }),
          caseStudy: defineLocations({ locations: [{ title: "Consulting", href: "/consulting" }, { title: "Corporate training", href: "/corporate-training" }] }),
          course: defineLocations({
            select: { title: "title.en", slug: "slug.current" },
            resolve: (doc) => ({ locations: doc?.slug ? [{ title: doc.title || "Course", href: `/courses/${doc.slug}` }, { title: "Courses", href: "/courses" }] : [] }),
          }),
        },
      },
    }),
    visionTool({ defaultApiVersion: apiVersion }),
  ],
});
