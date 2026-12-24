# CV Site – dakanat.github.io

## Dev Commands

```bash
bash scripts/setup.sh # Node (.node-version) via mise (if installed) + pnpm install; Orca runs it for new worktrees
                      # (native Windows: run it from Git Bash; a bare `bash` in PowerShell/cmd may be WSL's)
pnpm dev         # Start dev server at localhost:3000
pnpm build       # Static export to out/
pnpm lint        # Run ESLint
pnpm test        # Run Vitest in watch mode
pnpm test:run    # Run tests once (CI)
pnpm fetch-stats # Fetch AtCoder & Scholar stats → stats.json
pnpm build:pdf   # Render out/cv-{ja,en}.pdf from the built site (run after build; needs Chrome (Edge on Windows), or set CHROME_PATH)
```

## Architecture

- **Framework:** Next.js 16 (App Router) with static export
- **Styling:** Tailwind CSS v4
- **Language:** TypeScript (strict mode)
- **Testing:** Vitest + React Testing Library (jsdom)
- **Package manager:** pnpm (version pinned by `packageManager` in package.json; whichever pnpm runs switches to it)
- **Node version:** 26 LTS (`.node-version`, read by mise, the workflows and `setup.sh`); `engines` in package.json allows only versions that can import `.ts` directly (`build:pdf` does) and that vitest and jsdom support
- **CI/CD:** GitHub Actions → GitHub Pages

## i18n

- Locales: `ja` (default), `en`, listed once in `src/i18n/locales.ts` (`Locale` type; route params are narrowed with `isLocale`)
- Routing: `/[locale]/` dynamic segment (`src/app/[locale]/`)
- There is no `src/app/layout.tsx`: `[locale]/layout.tsx` and `(home)/layout.tsx` are separate root layouts, so `<html lang>` is right in the static HTML. `/ja/` ↔ `/en/` share one, which keeps the switch a client-side navigation (the star progress relies on it); keep it that way
- UI translations: `src/i18n/{ja,en}.ts` loaded via `getDictionary(locale)`
- CV data per locale: `src/data/cv.{ja,en}.ts`
- Root `/` sends Japanese-language browsers to `/ja/` and everyone else to `/en/` (client-side, `pickLocale`)

## Key Files

| Path | Description |
|------|-------------|
| `src/app/[locale]/page.tsx` | Main CV page (server component) |
| `src/app/[locale]/layout.tsx` | Root layout of the CV pages (`<html lang>`, per-language metadata) |
| `src/app/(home)/{layout,page}.tsx` | `/`: picks `/ja/` or `/en/` from the browser language |
| `src/app/global-not-found.tsx` | `404.html` (needs `experimental.globalNotFound` in `next.config.ts`) |
| `src/app/{sitemap,robots}.ts` | `/sitemap.xml` and `/robots.txt` |
| `src/components/RootDocument.tsx` | `<html>`/`<body>` shared by the root layouts and the 404 page (IBM Plex Sans JP 400/600, Mono 400/500/600, no italics; dark) |
| `src/components/` | Section components (Header, Education, etc.), timeline `Section`/`Row` |
| `src/components/Playground.tsx` | Stick-figure layer (canvases, star counter, tap-to-go) |
| `src/lib/walker/` | Walker engine: `world` (collision map), `dom` (rasterizes rendered glyphs), `nav` (surfaces + pathfinding), `pieces` (set pieces drawn as ASCII templates), `compose` (lays them out: small ones in the text column, lanes of larger scenes in the side margins), `props` (pipes/springs/stars, turns set pieces into props), `decor` (creatures, fires, grass), `walker` (behaviour), `ink` (palette, colour wave, sprites), `terrain` (set pieces and props, copied from cached canvases), `render` (everything animated), `engine` |
| `src/lib/site.ts` | Site URL and page paths |
| `src/lib/metadata.ts` | Page metadata: title, description, canonical, hreflang, Open Graph |
| `src/lib/cvText.ts` | CV → llms.txt text |
| `src/app/{llms.txt,cv.json}/route.ts` | Static `/llms.txt` and `/cv.json` for AI agents |
| `src/data/cv.ts` | CV types & locale-based loader |
| `src/data/cv.{ja,en}.ts` | CV content per locale |
| `src/i18n/locales.ts` | Locale list, `Locale` type, `pickLocale` (also imported by `build-pdf.mjs`, so no imports or non-erasable syntax) |
| `src/i18n/dictionaries.ts` | Dictionary type & async loader |
| `src/i18n/{ja,en}.ts` | UI translations per locale |
| `src/data/stats.json` | AtCoder/Scholar stats (committed, updated via `pnpm fetch-stats`) |
| `src/data/stats.ts` | Typed access to `stats.json`; import this, not the JSON (its inferred type changes with its content) |
| `scripts/fetch-stats.mjs` | Fetches the AtCoder rating & Semantic Scholar citation counts of the papers in `SCHOLAR_PAPER_IDS` (add new papers there); keeps the old `stats.json` unless everything was fetched |
| `scripts/build-pdf.mjs` | Prints the built CV pages to PDF with headless Chrome (print CSS in `globals.css`) |
| `orca.yaml` | Orca worktree setup hook: runs `scripts/setup.sh` through a git alias, so it uses bash on macOS/Linux/WSL and Git Bash on native Windows (where Orca runs the line with cmd.exe) |
| `.gitattributes` | Keeps `*.sh` LF on every checkout (bash fails on CRLF) |
| `.worktreeinclude` | Gitignored files copied into new worktrees (`.mcp.json`, `.claude`) by Orca and Claude Code |
| `next.config.ts` | Next.js config (static export, trailing slashes, global 404 page) |
| `vitest.config.mts` | Vitest config (jsdom, React plugin, `@` alias) |
| `.github/workflows/deploy.yml` | CI: `refresh-stats` (monthly/manual: fetch + commit stats.json, the only job with write access) → `build-and-deploy`: lint → test → fetch-stats → build → build:pdf → deploy |
| `.github/workflows/check.yml` | CI on pull requests: lint → test → script syntax check → build → build:pdf (no deploy). Keep in step with `build-and-deploy` in `deploy.yml` |
| `.github/dependabot.yml` | Monthly grouped npm / GitHub Actions version updates (7-day cooldown; `@types/node` majors are bumped by hand with `.node-version`; `typescript` majors are ignored until typescript-eslint and eslint-config-next support TypeScript 7). |

## Testing

- Config: `vitest.config.mts`, setup in `src/__tests__/setup.ts`
- Tests live alongside source: `src/{app,components,data,i18n,lib}/__tests__/`, `scripts/__tests__/`
- Fixtures: `src/__tests__/helpers/fixtures.ts`
- Run `pnpm test:run` before pushing
