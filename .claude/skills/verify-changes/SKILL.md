---
name: verify-changes
description: Choose and run the right checks for a change in compare-slide. Use after editing src, styles, wrappers, docs or build files, and before saying that work is finished.
---

# Verify a change

1. While working, run the narrow check:

   | Changed                             | Run                                                                          |
   | ----------------------------------- | ---------------------------------------------------------------------------- |
   | `geometry`, `options`, `plugins`    | `npm test`                                                                   |
   | `input.ts`                          | `npm run test:e2e -- input.spec.ts`                                          |
   | `view.ts`, `core.css`               | `npm run test:e2e -- render.spec.ts a11y.spec.ts`, and look at `npm run dev` |
   | React, Vue, element                 | `npm run test:e2e -- frameworks.spec.ts`                                     |
   | `package.json` exports, build files | `npm run build && npm run test:package`                                      |
   | `site/`, `deploy/`                  | `npm run test:e2e -- site.spec.ts`                                           |

2. Add a test that fails without your change. Use pixel checks (`colours` in `tests/e2e/helpers.ts`) for anything visual.
3. Update the docs, the website (rule 10 in `AGENTS.md`) and `CHANGELOG.md`.
4. Run `npm run format`, then `npm run check`.
5. Report what ran and what did not. Real devices and screen readers are never covered by these checks.

If many browser tests time out at once, the fixture page is probably broken. Build it with `npx vite build --config tests/fixtures/vite.config.ts` and read the error.
