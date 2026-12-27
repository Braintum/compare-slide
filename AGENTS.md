# compare-slide: guide for coding agents

Before/after image slider. TypeScript, no runtime dependencies, MIT. One core, with thin wrappers for React, Vue and a custom element.

Read [PROJECT_PLAN.md](PROJECT_PLAN.md) for status and next steps, and [docs/adr/README.md](docs/adr/README.md) before changing how something works.

## Commands

| Command                                  | Use                                             |
| ---------------------------------------- | ----------------------------------------------- |
| `npm run dev`                            | Demo site and playground                        |
| `npm run check`                          | Everything. Must pass before you call work done |
| `npm test`                               | Unit tests, about 2 seconds                     |
| `npm run test:e2e -- --project=chromium` | Browser tests, one browser                      |
| `npm run test:e2e -- input.spec.ts`      | Browser tests, one file                         |
| `npm run format`                         | Fix formatting                                  |
| `npm run build && npm run size`          | Bundle sizes against budgets                    |

First time: `npm install && npx playwright install chromium firefox webkit`.

## Where things are

| Path                       | Contents                                               |
| -------------------------- | ------------------------------------------------------ |
| `src/core/CompareSlide.ts` | Public class: state, events, lifecycle                 |
| `src/core/geometry.ts`     | Pure maths                                             |
| `src/core/options.ts`      | Defaults, validation, HTML attributes                  |
| `src/core/view.ts`         | All DOM changes, and undoing them                      |
| `src/core/input.ts`        | Pointer and keyboard                                   |
| `src/core/plugins.ts`      | Plugin runtime                                         |
| `src/core/wrapper.ts`      | Shared by the React and Vue wrappers                   |
| `src/styles/core.css`      | Layout, clipping and theme                             |
| `src/{react,vue,element}/` | Wrappers                                               |
| `tests/unit`, `tests/e2e`  | jsdom tests; real browser tests using `tests/fixtures` |
| `tests/package`            | Installs the packed tarball in an empty project        |
| `site/`                    | Demo and playground                                    |

## Rules

1. **Docs change with the code, in the same task.** `tests/unit/docs.test.ts` fails if an option, attribute, method, event or CSS variable is missing from the docs. It cannot check meaning, so read what you touched. Add user-visible changes to `CHANGELOG.md`.
2. **Behavior goes in the core.** Wrappers only translate props and events.
3. **No runtime dependencies.** No `innerHTML`, network requests or DOM access at import time.
4. **Every DOM change goes through `View`** and is undone in `destroy()`.
5. **Dragging must not read layout on every move.** The frame is measured once per drag.
6. **Position is physical.** Never flip it for `reverse` or RTL.
7. **Something does not work on a device?** Write it in `docs/browser-support.md`. Never list a browser or device as tested unless it was.
8. **Numbers in the docs come from a command.** Rerun it before you change one.
9. **Do not publish, push or tag** without the owner's explicit approval.

## Skills

Step-by-step guides, readable by any agent:

- [verify-changes](.claude/skills/verify-changes/SKILL.md): which checks to run for which change
- [write-plugin](.claude/skills/write-plugin/SKILL.md): add an optional module such as zoom or multi-image
- [release](.claude/skills/release/SKILL.md): prepare a version

## Pitfalls

- Fixture pages are named `*-page.html`. A file called `vue.html` next to the Vite config hides the `vue` package.
- React and Vue render the container's classes and first styles. After mounting the core owns them, so wrappers must not update them.
- A plain drag test in WebKit does not prove touch works. Touch and scrolling are tested through the Chrome DevTools protocol in the `android` project.
