# CLAUDE.md

This is ParaLogic's fork of air-datepicker 2.2.3, published to npm as **`@paralogic/air-datepicker`**. It starts
from [frappe/air-datepicker](https://github.com/frappe/air-datepicker) (t1m0n's v2.2.3 plus seconds in the timepicker),
which stock Frappe installs from git. The ParaLogic Frappe benches use this package instead. Build and release follow
the fork's datatable ([ParaLogicTech/datatable](https://github.com/ParaLogicTech/datatable)): manual releases through
GitHub Actions with semantic-release and `pl-v*` tags.

## Working rules

- **Don't stage, commit or push without the user's review.** Make changes in the working tree and show the diff. Each
  step (stage, commit, push, tag, history rewrite) needs an explicit go-ahead.
- Keep the build output compatible: frappe imports the files under `dist/` by path (see below).

## Remotes and consumers

- `origin`: `git@github.com:ParaLogicTech/air-datepicker.git`. The default branch is `master`.
- There is no upstream to merge: frappe's fork has been unchanged since 2019, and t1m0n's later versions (v3) are a
  rewrite.
- Consumers: `apps/frappe/package.json` in the v15 and v16 benches (`"@paralogic/air-datepicker": "^2.2.7"`).
- How frappe uses it, all through `dist/`:
  - JS: `import "@paralogic/air-datepicker/dist/js/datepicker.min.js"` in `public/js/controls.bundle.js`, and the
    `dist/js/i18n/datepicker.<lang>.js` files in `form/controls/datepicker_i18n.js`.
  - CSS: `@import "~@paralogic/air-datepicker/dist/css/datepicker.min"` in `public/scss/common/datepicker.scss`.
  - It is a jQuery plugin: `$(el).datepicker(options)`, instance from `.data("datepicker")`.

## Commands

```bash
npm ci              # deps (npm, package-lock.json committed)
npm run build       # gulp css js i18n → dist/css, dist/js, dist/js/i18n
npm test            # Playwright (playwright/tests/) against playwright/page.html on :8990 (needs a build first)
npm run test:ui     # Playwright UI mode
```

- `dist/` is gitignored. Run `npm run build` before the tests.
- First-time Playwright setup: `npx playwright install chromium`.
- `playwright/page.html` loads the built `dist/` files with jQuery, as frappe does, and sets up a popup and an inline
  picker. `playwright/tests/fork_features.spec.js` covers the fork's behaviour; add to it when changing it.
- `tests/` holds upstream's old mocha specs (run by opening `tests/index.html`), and `docs/` the upstream docs site
  (`gulp cssPage jade-en`). Neither is part of the build or the tests.

## Build and release

**Releases are manual.** A push to `master` only builds and tests (`.github/workflows/test-and-release.yml`). PRs do
the same (`test-pull-request.yml`). Merging never publishes anything.

To release, run **Test and Release → Run workflow** on `master` (Actions tab), or:

```bash
gh workflow run test-and-release.yml -R ParaLogicTech/air-datepicker --ref master                                     # dry run, computed version
gh workflow run test-and-release.yml -R ParaLogicTech/air-datepicker --ref master -f dry_run=false                    # publish, computed version
gh workflow run test-and-release.yml -R ParaLogicTech/air-datepicker --ref master -f version=X.Y.Z                    # dry run, exact version
gh workflow run test-and-release.yml -R ParaLogicTech/air-datepicker --ref master -f version=X.Y.Z -f dry_run=false  # publish, exact version
```

The run builds (`dist/` is built on the runner and never committed) and runs the Playwright tests, then releases:

- **`version` blank → computed version.** `npx semantic-release` (`.releaserc.json`, default plugins) derives the next
  version from conventional commits since the last `pl-v*` tag, publishes to npm, pushes a `pl-vX.Y.Z` tag and creates
  a GitHub release. Its dry run verifies npm (OIDC) and GitHub auth and prints the version it would release.
- **`version` given → exact version.** It checks the version is `X.Y.Z` and isn't on npm yet, tags `pl-v<version>` on
  `master`'s HEAD, publishes through trusted publishing and creates the GitHub release.
- **`dry_run` is on by default.** Always do a dry run first and check the version it reports.
- The manual trigger has to stay in `test-and-release.yml`, because the npm trusted publisher only accepts that
  workflow file.

Rules that follow from this:

- **Use conventional commit messages.** `fix:` gives a patch, `feat:` a minor, `BREAKING CHANGE:` in the footer a
  major. `build:`, `chore:`, `docs:`, `test:`, `ci:` don't count towards a release.
- **Merge PRs with "Create a merge commit"**, so the conventional commit messages survive.
- **Don't bump `version` in `package.json`.** It stays `0.0.0-development`; the release sets the real version on the
  runner.
- **Tags are `pl-v${version}`.** `pl-v2.2.7` marks the commit published as 2.2.7 (`e5477d2`), the last release before
  this setup (2.2.5 to 2.2.7 were published by hand). **Never delete the latest `pl-v*` tag**: without one reachable from
  `master`, semantic-release computes 1.0.0.
- npm auth uses trusted publishing (OIDC, `id-token: write`): the trusted publisher on npmjs.com points at
  `ParaLogicTech/air-datepicker`, workflow `test-and-release.yml`, with no environment.

After a release, in each bench's `apps/frappe`: bump the `@paralogic/air-datepicker` range in `package.json` if
needed, run `yarn` to refresh the lockfile, then `bench build --app frappe`.

To test against a bench before releasing, run `npm run build`, copy `dist/` into
`apps/frappe/node_modules/@paralogic/air-datepicker/`, then `bench build --app frappe`.

## Build notes

- gulp 5, `gulp-sass` 6 with dart-sass (`sass`), `gulp-clean-css`, autoprefixer (`overrideBrowserslist: ['last 2
  versions']`) and `gulp-uglify`. Tasks must return a stream or promise, or gulp 5 fails with "Did you forget to
  signal async completion?" (`css` and `js` write two outputs each and wait for both).
- Sass: no `/` division outside `calc()` (deprecated in Dart Sass), and no `(a/b)#{'%'}`: dart-sass puts a space
  before the `%`, which is invalid CSS. Use `calc()` or `* 0.5`.

## What the fork changes vs frappe's air-datepicker

frappe's benches depend on these:

- **Closed pickers stay in place.** A hidden picker gets `opacity: 0` and `pointer-events: none` instead of being moved
  to `left: -100000px`; `.datepicker.active` and `.datepicker-inline .datepicker` set `pointer-events: auto`.
- **`update(param, value, do_not_refresh_input)`.** A third argument skips rewriting the input's value, so frappe can
  reposition the picker (`update("position", ..., true)`) without overwriting what the user typed. Any call with two or
  more arguments applies `param` (upstream only accepted exactly two).
