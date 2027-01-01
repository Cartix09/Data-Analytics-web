#!/usr/bin/env node
/**
 * Renders the social preview images into public/og/ (1200 x 630 PNG):
 *
 *   pnpm og:render    after changing scripts/og/default.tsx or bootcamp.tsx
 *
 * They are static files, so crawlers get them without running the Worker and
 * the Worker does not carry an image renderer (about 0.6 MiB compressed, a
 * fifth of the Workers Free size limit). TypeScript compiles the designs; no
 * extra tools are needed.
 */
import ts from "typescript";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const here = import.meta.dirname;
const root = path.resolve(here, "../..");
// Inside the project, so the compiled designs resolve next/og and react.
const tmp = path.join(root, "node_modules/.cache/og");
mkdirSync(tmp, { recursive: true });

for (const [source, target] of [
  ["default.tsx", "default.png"],
  ["bootcamp.tsx", "bootcamp.png"],
]) {
  const { outputText } = ts.transpileModule(readFileSync(path.join(here, source), "utf8"), {
    // CommonJS: next/og has no ES module entry.
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const compiled = path.join(tmp, `${source.replace(/\.tsx$/, "")}.cjs`);
  writeFileSync(compiled, outputText);
  const design = createRequire(import.meta.url)(compiled);
  const png = Buffer.from(await design.default().arrayBuffer());
  writeFileSync(path.join(root, "public/og", target), png);
  console.log(`public/og/${target}: ${Math.round(png.length / 1024)} KB`);
}
