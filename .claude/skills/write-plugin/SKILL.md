---
name: write-plugin
description: Add an optional compare-slide module. Use when building a plugin that ships with the library.
---

# Add a plugin module

Check first that the owner approved this feature.

1. Read `docs/plugins.md` and `src/core/plugins.ts`. If the context lacks something, extend it for all plugins and record why in `docs/adr/README.md`. Do not reach into private state.
2. Create `src/plugins/<name>/index.ts` exporting a factory: `export const example = (options = {}): ComparePlugin => ({ … })`. Import only types from the core, so the core never contains plugin code.
3. Put CSS in `src/plugins/<name>/style.css`.
4. Add the entry to `scripts/build.mjs`, `exports` in `package.json`, and a budget in `scripts/size.mjs`. Extend the build's CSS step.
5. Test: both ends (0 and 100), both orientations, reverse, keyboard, disabled, destroy restoring the markup, and use together with other plugins.
6. Document it in `docs/plugins.md`, add it to the playground, and update `CHANGELOG.md`.
7. Follow the `verify-changes` skill.
