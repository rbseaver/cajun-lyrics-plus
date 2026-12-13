# LLM Handoff Log

This is a running project-context log for LLM sessions, not a replacement for the public `CHANGELOG.md`. Entries are newest first and capture the intent, important implementation decisions, validation, and any useful next steps.

When finishing meaningful repository work, add a concise, factual entry at the top. Include relevant files, decisions, and validation results; preserve older entries. Do not include secrets or sensitive data.

## 2026-12-13 — Honor X-Forwarded-For for rate-limit partitions

- Retroactive audit of the rate-limit/API-key work found a real defect: `GetPartitionKey` used `Connection.RemoteIpAddress`, which behind Render's proxy is the proxy's IP — every visitor would have shared one bucket. `Program.cs` now calls `UseForwardedHeaders` (X-Forwarded-For only, known networks/proxies cleared so any peer is trusted) before the pipeline. Render appends the real client IP, and `ForwardLimit=1` keeps only the rightmost entry, so spoofed XFF can't mint fresh partitions there.
- New integration tests: `ShouldPartitionRateLimitsByForwardedClientIp` (two XFF IPs get independent windows) and `ShouldNotConsumeRateLimitPermitsOnRejectedKeys` (401s never reach the limiter). 34 non-live integration tests pass; build clean.
- Review note: audit/review ran same-context (host lacks subagent isolation) — disclosed per global AGENTS.md.

## 2026-12-13 — API_KEY env fallback for single-var deploys (Render)

- `ApiKeyMiddleware` now falls back to the plain `API_KEY` environment variable when `ApiKey:Value` is empty — Render's dashboard only offers ordinary env vars, and Render auto-exposes service env vars as Docker build args. The Dockerfile frontend stage declares `ARG API_KEY` and builds with `VITE_API_KEY="${VITE_API_KEY:-${API_KEY}}"`, so **one `API_KEY` env var on Render covers both the baked-in SPA key and the runtime check**. Explicit `VITE_API_KEY`/`ApiKey__Value` still win where set.
- Validation: 11 middleware unit tests pass (2 new: env fallback, config precedence).

## 2026-12-13 — Release v1.10.0

- Released the rate-limit + API-key guard feature (plus the earlier changelog back-link removal). `npx release-it --ci` bumped to 1.10.0, updated `CHANGELOG.md`, tagged `v1.10.0`, pushed `main` with `--follow-tags`.

## 2026-12-13 — Rate limiting + API key guard on /api/*

- Implemented the planned upstream-protection work: `CajunLyrics.Api/Middleware/ApiKeyMiddleware.cs` rejects every `/api/*` request without a matching `X-Api-Key` header (401 + short body, constant-time compare). Expected value comes from `ApiKey:Value` config; **empty/unset fails closed** — all API calls 401. `/health`, static files and the SPA fallback are exempt. `Program.cs` pipeline: `UseStaticFiles` → key middleware → `UseRateLimiter` → endpoints.
- Rate limiting via `AddRateLimiter` + named policies in `RateLimitPolicies.cs`, applied with `[EnableRateLimiting]` on the two upstream-calling actions: `lyric` 60/min, `search` 30/min, fixed window partitioned by client IP. 429 responses include `Retry-After`. Translation is key-gated (whole `/api/*` surface) but NOT rate-limited.
- SPA sends the key via `apiRequestHeaders()` (`src/api/apiRequestHeaders.ts`) reading `VITE_API_KEY` at build/dev time; wired into `lyricsApi.ts` and `translationApi.ts`. Added `CajunLyrics.Web/.env.example` (`VITE_API_KEY=dev-api-key`) and gitignored `.env*`.
- Config/deploy: `appsettings.Development.json` sets dev default `dev-api-key`; `appsettings.json` ships empty (fail closed). `docker-compose.yml` passes one `API_KEY` env var to both sides — `ApiKey__Value` (runtime) and `VITE_API_KEY` build arg (baked into bundle). **Deployments must set `API_KEY` at image build time AND runtime or the SPA/API pair won't agree.** Render/other hosts need the same two-sided wiring.
- Tests: 9 unit tests for the middleware (`WhenUsingApiKeyMiddleware`), integration fixtures `WhenGuardingApiRequests` (401/200/bypasses) and `WhenRateLimitingLyricsEndpoints` (exhausts real 60/30 windows on a dedicated factory so partitions can't leak). `LocalUpstream` now configures `ApiKey:Value` and `WhenCallingLyricsEndpoint`'s client sends the header.
- Validation passed: `dotnet build` clean (only the known NU1902 advisory), 86 unit + 32 non-live integration tests, 48 frontend tests, oxlint, `vite build`, `git diff --check`. Live-tier fixture untouched (it exercises Lib directly, no HTTP pipeline).

## 2026-12-05 — Refactor routing into a page table

- `App.tsx` now resolves `window.location.pathname` through a `pages` map (`/` → `HomePage`, `/changelog` → `ChangelogPage`, `/resources` → `Resources`) plus a `navItems` array; each page component renders its own `<main>`. Added `HomePage.tsx` (search UI + `useLyricSearch`, moved out of `App`) and `ChangelogPage.tsx` (thin wrapper over `Changelog`); `Resources` now renders its own `<main>`.
- Unknown paths still fall back to home — pinned by a new characterization test. Adding a route is now: one `pages` row + one `navItems` row (if it belongs in the nav) + a component.
- Validation passed: `npm run test:run` (44 tests), `npm run lint`, `npm run build`.

## 2026-12-05 — Next up: rate limiting + API key auth

- Planned work (not started): guard the API so callers can't bypass the UI and hammer the upstream CajunLyrics.com API, which is already rate-limited. User considers this level of protection sufficient for the app's scale — not pursuing heavier auth.
- Decided approach (2026-12-05 discussion): **rate limiting is the primary control** — .NET's built-in `System.Threading.RateLimiting` (`AddRateLimiter` + `UseRateLimiter` in `Program.cs`), partitioned by client IP on `/api/*`, tuned under the upstream's limits. API key auth as secondary friction — understood to be obfuscation only (any secret in the SPA bundle is extractable), bundled via a `VITE_` env var like the version stamp.
- Rejected alternatives: Origin/Referer checks and CORS (browsers enforce those for users, not scripts), "frontend-only" restriction (impossible — the bundle is public), signed-cookie-on-page-load (scriptable, adds a step not a wall).
- Open questions for implementation: exact rate limits per endpoint, whether `/health` and static files stay unlimited (probes need it), where the key check lives (middleware vs. filter vs. endpoint convention), and how the key reaches the SPA in dev vs. the Docker build.

## 2026-12-05 — Add HTTP smoke test for the serving path

- Added `scripts/smoke.mjs` (`npm run smoke`): builds the SPA, stages `dist` into `CajunLyrics.Api/wwwroot` (now gitignored), runs the API with `ASPNETCORE_ENVIRONMENT=Docker` on port 5199, and asserts `/health`, `/`, `/resources`, `/changelog` (plus trailing-slash variants) return the SPA shell, and that the JS bundle carries the `version+sha.` stamp. No browser needed.
- Wired a `smoke_tests` job into both `.github/workflows/ci.yml` (setup-node + setup-dotnet) and `.gitlab-ci.yml` (Node 22 installed into the dotnet/sdk image via NodeSource); added to both `release_gate` needs lists.
- Validation passed: `npm run smoke` locally — all 8 checks green; both CI YAMLs parse.

## 2026-12-05 — Stamp local builds with version+sha

- `CajunLyrics.Web/vite.config.ts` now sets `VITE_APP_VERSION` to `<version>+sha.<HEAD>` (same format as the Dockerfile) when unset, so `npm run dev`/`vite build` show the release-style footer version locally. Explicit env values still win; non-git checkouts fall back to `development`. Stamp is computed at server start — restart dev after committing to refresh the SHA.
- Validation passed: `npm run test:run` (43 tests), `npm run lint`, `npm run build` (version string verified in bundle), `git diff --check`.

## 2026-12-05 — Remove changelog back link

- Removed the "Back to lyrics" button from `/changelog` (redundant with the header nav's Home link) and deleted the unused `.changelog-page__home` CSS. Test now asserts the link is absent.
- Validation passed: `npm run test:run` (43 tests), `npm run lint`, `npm run build`, `git diff --check`.

## 2026-12-05 — Release v1.9.0

- Released the resources page/site nav feature plus a header-spacing tweak (`style(web)` commit, not listed in the changelog). `npm run release` needs `npx release-it --ci` non-interactively — the default run aborts on its commit prompt.
- Pushed `main` and tag `v1.9.0` (`7d3888d`).

## 2026-12-05 — Add /resources page and site nav

- Added a `/resources` route in `CajunLyrics.Web/src/App.tsx` alongside `/changelog` via pathname checks (`isChangelogPage`, `isResourcesPage`, `isHomePage`); the pathname is normalized (trailing slashes stripped, lowercased) before comparison so `/resources/` and `/changelog/` render correctly, and the header title renders as `<h1>` only on the home page so sub-pages keep a single h1.
- Added a site `<nav>` inside `.app-header` with "Home" (`/`) and "Resources" (`/resources`) links on every page; the active page's link gets `aria-current="page"`. Added a new `src/components/Resources.tsx` placeholder page ("being compiled" copy). New BEM-ish CSS in `src/index.css` (`.app-nav*`, `.resources-page*`) follows the existing changelog-page card pattern.
- Validation passed: `npm run test:run` (43 tests), `npm run lint` (0 warnings/errors), `npm run build`, `git diff --check`.

## 2026-12-05 — Copy lyrics as plain text or Markdown

- Added a keyboard-accessible “Copy lyrics” control to `LyricCard` with plain-text and Markdown actions. Plain text copies the source lyric unchanged; Markdown adds only available title and artist metadata. Success and clipboard failure use distinct accessible feedback.
- Validation passed: focused LyricCard tests (11), full frontend suite (36, single worker), lint, production build, and `git diff --check`.

## 2026-11-18 — Render the changelog on its own page

- Replaced the footer's expandable changelog with a `/changelog` page that renders the full markdown document in normal page flow. The FrancoLyrics header link and a prominent “Back to lyrics” link return to `/`.
- Added route and navigation regression tests. Validation passed: 29 frontend tests, lint, production build, and `git diff --check`.

## 2026-11-18 — Position translation popover by selected text

- Replaced the fixed bottom-right translation popover placement with selection-anchored positioning. The popover flips above the selection or clamps to the viewport when space is limited.
- Added a LyricCard regression assertion for positioning relative to the selected lyric range. Validation passed: 28 frontend tests, lint, production build, and `git diff --check`.

## 2026-11-17 — Pass DeepL key into Docker Compose

- Updated `docker-compose.yml` to pass the host's `DEEPL_API_KEY` into the API container without adding the key to the image or repository.
- Validation passed: `docker compose config --quiet` and `git diff --check`.

## 2026-11-17 — Translate selected lyric text with DeepL

- Added an explicit selection-to-translate popover for lyric text, defaulting to English and marking results as machine translations. Selection is capped at 5,000 characters in both the UI and API.
- Added `POST /api/Translation/translate` and a DeepL Free API client; the API reads `DEEPL_API_KEY` from its process environment, so the key is never sent to the browser. The app starts without a key and returns 503 for translation until configured.
- Validation passed: 77 backend unit tests, 22 non-live integration tests, 28 frontend tests, frontend lint and production build, and `git diff --check`. No live DeepL request was made. Integration test restore still reports the existing moderate NU1902 advisory for `Microsoft.AspNetCore.WebUtilities` 2.3.0.

## 2026-10-25 — Use Render's deployed commit SHA

- The Dockerfile now falls back to Render's build-provided `RENDER_GIT_COMMIT` when `APP_COMMIT` is unset, preserving the existing GitLab CI argument. GitHub Actions now builds with the Render argument name to cover that path in CI.
- Validation passed: Docker image built with a simulated `RENDER_GIT_COMMIT`, and the full SHA was found in the bundled frontend; `git diff --check` passed.

## 2026-10-25 — Render changelog in the frontend

- Replaced the footer's GitHub changelog link with an accessible disclosure that renders the bundled `CHANGELOG.md` via `react-markdown`; raw HTML is not enabled. Added Vite filesystem access to the repository root and copied the changelog into the Docker frontend build stage.
- Added a regression test for opening the release notes. Validation passed: 25 frontend tests, lint, production build, Docker image build, and `git diff --check`.

## 2026-10-25 — Link footer version to changelog

- Made the footer's version label link to the repository's `main/CHANGELOG.md` on GitHub, which works from the deployed app.
- Consolidated the legacy `0.0.0` feature and bug-fix entries under the `1.0.0` release and removed the standalone `0.0.0` section.
- Validation passed: 25 frontend tests, lint, production build, and `git diff --check`.

## 2026-10-25 — Show release version in the footer

- Added a footer version label sourced from Vite's `VITE_APP_VERSION`, with `development` for non-image local frontend builds. The Dockerfile composes the root package version and full CI commit SHA as SemVer build metadata (`1.5.4+sha.<full-sha>`).
- Both GitHub Actions and GitLab image builds now pass their commit SHA into Docker. The root package version is read at image build time, so release-it version bumps flow into the deployed UI without another release-specific edit.
- Added footer regression coverage. Validation passed: all 25 frontend tests, lint, production frontend build, Docker image build, and `git diff --check`.

## 2026-10-25 — Avoid duplicate Actions run numbers

- Updated `.github/workflows/ci.yml` so tag-triggered custom titles contain the tag and full commit SHA, while other runs use `CI`. GitHub appends the unique workflow run number to the displayed title, so it is intentionally omitted from `run-name` to avoid duplication.
- No job behavior or GitLab CI configuration changed.

## 2026-10-25 — Validate API search inputs

- Added controller validation for blank search criteria, blank artist/title in direct lyric lookup, nonpositive lyric IDs, unsupported language filters, and language lists longer than the supported set. Library-level custom language support remains unchanged.
- Added unit and HTTP integration coverage. Validation passed: 68 unit tests, 20 non-live integration tests, and `git diff --check`.

## 2026-10-25 — Add GitHub Actions CI

- Added `.github/workflows/ci.yml` alongside the unchanged `.gitlab-ci.yml`. Actions runs on pushes to `main`, tags, and pull requests targeting `main`, with frontend, unit, hermetic integration, Docker build, and tag-only release gates.
- Kept the live-upstream integration canary excluded and uploaded test/coverage results as seven-day artifacts. Updated `.github/copilot-instructions.md` to document both CI systems.
- Validation passed: workflow YAML and gate assertions, 24 frontend tests, 58 .NET unit tests, 17 non-live integration tests, and the Docker image build.

## 2026-10-25 — Create a durable LLM handoff log

- Added this tracked log and linked it from `AGENTS.md` and `.github/copilot-instructions.md`.
- No application code changed; documentation-only change.

## 2026-10-25 — Fetch selected lyrics by upstream ID

- Fixed lyric retrieval for search results whose exact title could not be resolved reliably by the upstream artist/title search. For example, “Ça, Ça C'est Dur” was found as ID `1054`, while title lookup could return a different song (ID `1065`).
- The frontend now fetches a selected result by its upstream ID; the API and library support ID-based retrieval while preserving artist/title lookup for compatibility. The service verifies the upstream response ID to prevent returning a different song.
- Added regression coverage and a local WireMock fixture. Relevant areas: `CajunLyrics.Api/Controllers/LyricsController.cs`, `CajunLyrics.Lib/Services/`, `CajunLyrics.Lib/Helpers/RequestUtilities.cs`, `CajunLyrics.Web/src/`, and the unit/integration test projects.
- Validation passed: frontend tests (24), lint, and production build; .NET solution build (0 warnings/errors), 58 unit tests, and 17 non-live integration tests. Live-upstream tests were excluded.
- Released and pushed as v1.5.3. `main` is at `67e8042` (`chore: release v1.5.3`); fix commit is `953ff61`.
- No known follow-up work remains. Search-result IDs are the reliable identity for selecting a lyric; the legacy artist/title path remains supported for existing clients.

## 2026-10-24 — Apply the Acadian Maritime palette

- Updated `CajunLyrics.Web/src/index.css` to use deep navy surfaces, Atlantic blue for interaction, and aged gold for cultural accents and metadata. Kept the existing layout and long-lyric readability; reduced the search button's visual dominance.
- Frontend tests (24) and production build passed.
- Committed as `6c1a3b8 style(web): apply Acadian Maritime color palette`.
