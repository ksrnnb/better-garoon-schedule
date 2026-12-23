# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project context

Chrome Manifest V3 extension that augments Cybozu Garoon's cloud (`*.cybozu.com`) schedule UI. One surface today:

1. A "ToDo" tab injected into Garoon's "Simple Add" schedule dialog that posts to Garoon's `/g/todo/command_add.csp` endpoint.

This feature is a pure DOM scraper — Garoon has no public API for this surface, so selectors and undocumented endpoints are load-bearing and **will break when Garoon ships UI changes**. Treat any selector or form field name as a contract that needs a corresponding test or fixture when changed.

This is **not** an official Cybozu product. Only cloud Garoon is supported; on-prem is out of scope.

## Commands

```sh
pnpm install
pnpm build:dev    # webpack dev build → dist/
pnpm build        # NODE_ENV=production webpack && scripts/zip.sh → archive.zip
pnpm start        # webpack --watch
pnpm icons        # regenerate PNG icons from src/icon/calendar.svg via sharp
pnpm typecheck    # tsc --noEmit -p tsconfig.test.json
pnpm lint         # eslint src     (also: pnpm lint:fix)
pnpm test         # vitest run     (also: pnpm test:watch)
```

Run a single test file: `pnpm test src/content/dialog/__tests__/todoPanel.test.ts`. Run a single test: `pnpm test -t 'name fragment'`.

CI (`.github/workflows/ci.yml`) runs `pnpm lint && pnpm typecheck && pnpm test` on Node 24 with pnpm 10.33.0.

### Release

Releases are driven by the version in `package.json` / `public/manifest.json` (kept in sync by `pnpm bump <major|minor|patch>`, see `scripts/bump.mjs`; the `bump-version` skill wraps the whole PR flow). Merging a version bump into `main` triggers `.github/workflows/release.yml`: if no tag for that version exists, it builds, uploads to the Chrome Web Store (API v2, auth via GCP Workload Identity Federation in the `chrome-web-store` environment), submits for review, then creates the tag and a GitHub Release (auto-generated notes, `archive.zip` attached). Don't create tags or releases by hand — a tag is the record that the version was submitted.

To load the unpacked extension in Chrome: `pnpm build:dev`, then load `dist/` from `chrome://extensions` (developer mode).

## Architecture

Two webpack entry points (see `webpack.config.ts`), each emitted to `dist/` next to `public/` assets copied verbatim by `CopyWebpackPlugin`:

- `src/content_scripts.ts` → `content_scripts.js` — injected into `https://*.cybozu.com/g/*` at `document_idle` per `public/manifest.json`. Bootstraps the dialog enhancer.
- `src/options.ts` → `options.js` — backs `public/options.html` (the `options_ui` page).

### Storage and i18n

- `src/common/store/index.ts` wraps `chrome.storage.local` under the single key `grn.config`. `load()` merges with `defaultConfig`; `save()` does a read-modify-write so partial updates don't drop fields.
- `src/common/util/message.ts` (`t(key, fallback)`) reads `chrome.i18n.getMessage`. `localizeHTML()` replaces `__MSG_..__` tokens in `document.body.innerHTML` for static HTML pages. New user-facing strings must be added to **both** `public/_locales/ja/messages.json` and `public/_locales/en/messages.json`; `default_locale` in the manifest is `ja`.

### Dialog enhancer (`src/content/dialog/`)

- `controller.ts` is the entry point. It uses `observer.ts` to wait for `[id^="sch-simple-add"][id$="-dialog"]`, then injects a tab bar (`tabs.ts`) above Garoon's `.simpleAddTable-grn` and a custom ToDo panel (`todoPanel.ts`) next to it. The schedule table and todo panel are mutually toggled via `display`. Garoon's close button is *moved* into the tab bar so it stays visible across tabs (DOM relocation preserves listeners).
- `observer.ts` is a generic "apply once per matching root" pattern. The handler returns `false` to defer marking-as-applied when the inner DOM isn't ready (the next mutation retries). It also stops observing once `chrome.runtime.id` becomes undefined — content scripts keep running after the extension is reloaded/disabled, and any `chrome.*` call would otherwise throw "Extension context invalidated".
- `todoPanel.ts` posts a `multipart/form-data` request to `/g/todo/command_add.csp?` with `same-origin` credentials. The CSRF ticket (`csrf_ticket`) and `bdate` are read from hidden inputs inside the dialog root via `readDialogContext()`. After a successful POST, the page is reloaded so the new ToDo appears in Garoon's UI.
- `style.ts` deliberately reuses Garoon's own CSS classes (`simpleAddTable-grn`, `inputFrame-grn`, `simpleAddTitle-grn`, `simpleAddMemo-grn`, `buttonPostMain-grn`) for the injected form so it visually matches the schedule tab. Only elements without a Garoon equivalent are styled directly.

## Testing

- `vitest` with the `jsdom` environment (`vitest.config.ts`). Tests live next to the code as `src/**/*.test.ts` (typically under a `__tests__/` folder).
- `tsconfig.test.json` is what `pnpm typecheck` runs against — the production `tsconfig.json` targets `es5/commonjs` for ts-loader. Test code may rely on test-only types.
- `test/setup.ts` runs `vi.restoreAllMocks()` and `vi.useRealTimers()` after each test — assume timers and mocks are reset between tests, but write tests that don't lean on cross-test ordering.
- jsdom does not lay out elements. Tests that exercise positioning (e.g. `startTimeIndicator`) must stub `offsetParent` and `getBoundingClientRect()` — see `timeIndicator.test.ts` for the pattern.

## Style

ESLint flat config (`eslint.config.mjs`) enforces Prettier formatting (single quotes, 80 col, trailing commas, 2-space, `arrowParens: 'avoid'`) and bans `any` (`@typescript-eslint/no-explicit-any: error`). Run `pnpm lint:fix` before committing.
