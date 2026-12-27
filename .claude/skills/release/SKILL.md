---
name: release
description: Prepare a compare-slide release, covering version, changelog, measurements and package checks. Use when the owner asks to release or cut a version. Never publishes without explicit approval.
---

# Prepare a release

1. Choose the version by SemVer. Renaming a CSS variable, class, attribute, option or event is a breaking change.
2. Run `npm version <version> --no-git-tag-version` and date the entry in `CHANGELOG.md`.
3. Run `npm run check`, then `npm run bench`. Copy the results into `docs/performance.md`, `docs/competitive-analysis.md` and the sizes in `README.md`.
4. Update tested versions and dates in `docs/browser-support.md`.
5. List the checks that `docs/browser-support.md` and `docs/accessibility.md` mark as not tested, and go through them with the owner.
6. Run `npm pack --dry-run` and check the file list.
7. Show the owner the version, changelog and open points, and ask for approval. Only then: commit, tag, `npm publish`.
