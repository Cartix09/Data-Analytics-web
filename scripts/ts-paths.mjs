/**
 * Lets Node run the project's TypeScript directly (node --import
 * ./scripts/ts-paths.mjs file.ts): resolves the "@/..." alias and
 * extensionless relative imports the way Next.js does. Node strips the types.
 */
import { registerHooks } from "node:module";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const candidates = (base) => [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, `${base}.js`, path.join(base, "index.ts")];

registerHooks({
  resolve(specifier, context, nextResolve) {
    // Only the project's own files: packages keep Node's normal resolution.
    if (!context.parentURL?.startsWith("file:") || context.parentURL.includes("/node_modules/")) return nextResolve(specifier, context);
    let base = null;
    if (specifier.startsWith("@/")) base = path.join(root, specifier.slice(2));
    else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:"))
      base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    if (base) {
      const hit = candidates(base).find((p) => existsSync(p) && statSync(p).isFile());
      if (hit) return nextResolve(pathToFileURL(hit).href, context);
    }
    return nextResolve(specifier, context);
  },
});
