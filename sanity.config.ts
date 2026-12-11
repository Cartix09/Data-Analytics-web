import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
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
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
});
