/**
 * Webpack loader: build-time backport of facebook/react#35494
 * ("[Fiber] Correctly handle replaying when hydrating", January 2026).
 *
 * The React DOM canary bundled with Next 15.5 (19.2.0-canary-20250818) does
 * not restore the hydration cursor when a host element suspends on a streamed
 * RSC row and is replayed. The replay then tries to claim the element's first
 * child as the element itself and throws React error #418. Safari runs the
 * page scripts while the payload is still streaming, so it hits this on slower
 * connections; the whole page is then re-rendered on the client.
 *
 * This adds the upstream popHydrationStateOnInterruptedWork() unchanged in
 * logic. It is a no-op once Next ships a React build that already contains
 * the fix, and it only warns (never breaks the build) if React's code changes.
 * Remove this file and the rule in next.config.ts after upgrading to a Next
 * release that bundles React with #35494.
 */
const FIX = `function popHydrationStateOnInterruptedWork(fiber) {
  if (fiber !== hydrationParentFiber) return;
  if (!isHydrating) {
    popToNextHostParent(fiber);
    isHydrating = !0;
    return;
  }
  popToNextHostParent(fiber);
  5 === fiber.tag && null != fiber.stateNode && (nextHydratableInstance = fiber.stateNode);
}
`;

module.exports = function reactHydrationReplayFix(source) {
  if (source.includes("popHydrationStateOnInterruptedWork")) return source;

  const replay = /(case 5:\s*\n\s*resetHooksOnUnwind\((\w+)\);)(\s*\n\s*default:)/g;
  const matches = source.match(replay) || [];
  const anchor = "function popToNextHostParent(fiber) {";
  if (matches.length !== 1 || source.split(anchor).length !== 2) {
    this.emitWarning(
      new Error("react-hydration-replay-fix: React DOM changed, fix not applied. Check whether facebook/react#35494 is included and remove scripts/react-hydration-replay-fix.cjs.")
    );
    return source;
  }
  return source
    .replace(anchor, FIX + anchor)
    .replace(replay, (_m, head, unit, tail) => `${head}\n      popHydrationStateOnInterruptedWork(${unit});${tail}`);
};
