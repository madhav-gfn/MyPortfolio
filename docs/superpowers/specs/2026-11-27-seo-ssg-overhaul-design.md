# SEO & Build-Time SSG Overhaul Design Spec

**Date:** 2026-11-27  
**Canonical Domain:** `https://www.madhavmishra.me` (apex `madhavmishra.me` redirects `301` to `www`)  
**Primary Search Focus:** Personal brand & recruiter queries (`Madhav Mishra`, `Madhav Mishra IIIT Nagpur`, `Madhav Mishra portfolio`, `Madhav Mishra resume`, `Madhav Mishra developer / AI engineer`), plus project and article discovery.  
**Visual Constraint:** Preserve the existing dark/black/white/red visual aesthetic, typography, animations, 3D Lanyard, `AskMadhav` assistant, `TargetCursor`, and `SkeletonGameOfLife` without visual degradation.

---

## 1. Architecture Overview

The current frontend (`frontend/`) is a client-side React 19 + Vite SPA whose `index.html` ships an empty `<div id="root"></div>`, lacks metadata/structured data/discovery files, and relies on client-side fetches (`Projects.jsx`, `Blogs.jsx`) before rendering page content.

This design implements **Vite Build-Time Static Pre-rendering (SSG) + Full SEO & AI-Search Discovery Suite**:

1. **Shared Profile & SEO Source (`src/data/profileData.js`, `src/data/seoConfig.js`):** Single source of truth for Madhav Mishra's bio, education, experience, skills, awards, certifications, social links, canonical domain, and fallback handles (`githubUsername: 'madhav-gfn'`, `mediumUsername: '@madmishra72'`).
2. **Build-time data snapshotting (`frontend/scripts/sync-seo-data.mjs`):** Fetches GitHub repositories and Medium RSS posts during `npm run build` (loading `frontend/.env` via Vite's `loadEnv` plus `process.env`) with deterministic local fallbacks so builds never fail offline or under API rate limits.
3. **Dual Vite build + flat-file static route rendering (`frontend/scripts/prerender.mjs` + `frontend/src/entry-server.jsx` + `frontend/vite.config.js`):**
   - `vite.config.js` accepts `({ isSsrBuild })` and disables `manualChunks` during SSR builds (`isSsrBuild ? {} : { output: { manualChunks: ... } }`) so Rollup never fails with `EXTERNAL_MODULES_CANNOT_BE_INCLUDED_IN_MANUAL_CHUNKS`.
   - Renders every route using `StaticRouter` from `react-router-dom` (with `<BrowserRouter>` extracted from `App.jsx` into `main.jsx`) and writes flat HTML files (`dist/index.html`, `dist/about.html`, `dist/projects.html`, `dist/projects/<slug>.html`, `dist/resume.html`, `dist/blogs.html`, `dist/contact.html`, `dist/404.html`), matching both Vercel `cleanUrls: true` + `trailingSlash: false` and `vite preview` extensionless HTML resolution.
4. **SSR-safe client hydration (`frontend/src/main.jsx` + `<ClientOnly>`):** Uses `hydrateRoot` when `#root` already contains pre-rendered element markup and `createRoot` during `vite dev`. Defers browser-only/WebGL components (`Lanyard`, `TargetCursor`, `SkeletonGameOfLife`, `AskMadhav`) until after mount so server HTML matches initial hydration cleanly and improves Core Web Vitals (FCP, LCP, INP).
5. **Crawler & AI-Search discovery artifacts:** Emits `robots.txt`, dynamic `sitemap.xml`, `llms.txt`, `llms-full.txt`, `rss.xml`, `site.webmanifest`, branded `1200x630` Open Graph image (`/og-image.png`), IndexNow key file + `scripts/ping-indexnow.mjs`, and canonical Vercel edge rules (`frontend/vercel.json`).

---

## 2. Build-Time Data Snapshot Pipeline

### 2.1 Module: `frontend/scripts/sync-seo-data.mjs`
Exports `syncSeoData({ rootDir, mode = 'production', logger = console })` and runs standalone (`npm run seo:sync`) as well as at the start of `npm run build`.

- Loads environment variables using Vite's `loadEnv(mode, rootDir, '')` merged with `process.env`, falling back to `SITE_CONFIG.githubUsername` (`'madhav-gfn'`) and `SITE_CONFIG.mediumUsername` (`'@madmishra72'`).
- **GitHub Projects Sync (`src/data/generatedProjects.json`):**
  - Fetches `https://api.github.com/users/<username>/repos?per_page=100&sort=updated` (attaching `Authorization: Bearer <token>` if `GITHUB_PAT` or `GITHUB_TOKEN` is set in env, 8-second timeout).
  - Filters repositories whose `topics` include `portfolio` or `others` (case-insensitive).
  - For each repo, fetches `languages_url` and `https://raw.githubusercontent.com/<username>/<repo>/main/preview/project.json` (5-second timeout).
  - Merges with `src/data/projectOverrides.js` (`getProjectOverride(repo.name)`), normalizing each record with:
    - `id`, `slug` (`slugify(repo.name)`, unique), `title` (repo name), `displayTitle`, `description`, `techStack`, `features`, `topics` (preserving `'portfolio'`/`'others'` plus tech topics), `category` (`'featured'` if `portfolio` in `topics`, else `'other'`), `github` (`repo.html_url`), `liveDemo` (`repo.homepage || ''`), `createdAt`, `updatedAt`, `thumbnail` (`preview/thumbnail.png` URL or GitHub OpenGraph URL).
  - **Fallback behavior:** If GitHub API fails, rate-limits (403), or times out:
    1. Keep existing non-empty `src/data/generatedProjects.json` on disk if present.
    2. Otherwise synthesize a deterministic baseline array from `projectOverrides.js` + `profileData.featuredProjects`, filling `slug`, `title`, `displayTitle`, `description`, `techStack`, `features`, `topics: ['portfolio']` (or `['others']`), `category`, `github` (populated as `"https://github.com/<username>/<repo>"` ONLY when `repoName` is explicitly mapped, otherwise `""`), `thumbnail` (populated from `preview/thumbnail.png` / OpenGraph URL when `repoName` is mapped, otherwise `""`), and `liveDemo: ""`, ensuring `/projects` and every `/projects/:slug` pre-render with complete data. (Any draft `TODO: verify` comments in `projectOverrides.js` are cleaned up during implementation so all copy is accurate.)
- **Medium Blog Sync (`src/data/generatedBlogs.json`):**
  - Normalizes handle (`@madmishra72`) and fetches `https://medium.com/feed/<handle>` with a desktop browser `User-Agent` (8-second timeout).
  - Parses `<item>` XML blocks into `{ id, slug, title, link, author, pubDate, categories, contentHtml, text, excerpt, thumbnail, readingMinutes }` (reusing a shared pure RSS parser/normalizer helper compatible with Node & browser).
  - **Fallback behavior:** If Medium blocks, errors, or times out, reuse existing `src/data/generatedBlogs.json` on disk if present, otherwise write `[]`.

### 2.2 Runtime Integration (`Projects.jsx`, `ProjectModal.jsx`, `Blogs.jsx`)
- **Env fallback safety:** `Projects.jsx`, `ProjectModal.jsx`, and `Blogs.jsx` resolve `const githubUsername = import.meta.env.VITE_GITHUB_USERNAME || SITE_CONFIG.githubUsername` and `const mediumUsername = import.meta.env.VITE_MEDIUM_USERNAME || SITE_CONFIG.mediumUsername`, eliminating `undefined` URLs or false "not configured" errors if `.env` is absent.
- **`Projects.jsx`:**
  - Initializes `projects` directly from `generatedProjects` (`isLoading` starts `false` when `generatedProjects.length > 0`).
  - Preserves existing `topics` filtering (`'portfolio'` for Featured, `'others'` for Other Projects, falling back to `category === 'featured'` / `'other'`).
  - Performs silent background refresh from GitHub API in `useEffect`; if refresh fails or rate-limits while snapshot data is populated, preserves snapshot data silently instead of rendering an error state.
- **`Blogs.jsx`:**
  - Initializes `posts` directly from `generatedBlogs` and initializes `isLoading` as `false` (SSR never renders `<Loader />` even when `generatedBlogs` is `[]`, instead rendering the full page header and empty-state copy or articles immediately).
  - Runs background refresh via `fetchMediumPosts` in `useEffect` (showing a subtle inline refresh indicator only while updating, and never wiping snapshot posts on network error).
  - Formats dates via shared `formatUtcDate(dateString)` with `timeZone: 'UTC'` so SSR and client hydration always produce identical strings.

---

## 3. Routes & Page Designs

### 3.1 Route Inventory & Router Split
- Extract `<BrowserRouter>` out of `App.jsx` into `main.jsx`. `App.jsx` accepts optional routing/location via React Router context (rendered inside `<BrowserRouter>` on client and `<StaticRouter location={url}>` in `entry-server.jsx`).
- Routes inside `App.jsx`:
  - `/` — `Home`
  - `/about` — `About`
  - `/projects` — `Projects`
  - `/projects/:slug` — `ProjectDetail` (new)
  - `/resume` — `Resume` (new)
  - `/blogs` — `Blogs`
  - `/contact` — `Contact`
  - `*` — `NotFound` (new; also rendered for `/404` during prerender -> `dist/404.html`)

### 3.2 `ProjectDetail.jsx` (`/projects/:slug`)
- Resolves project from `generatedProjects` by `slug` (or case-insensitive `title` match). If not found, renders `<NotFound />`.
- Fetches optional live `preview/project.json` in `useEffect` on client if extra metadata is available.
- Styled to match `About.jsx` / `ProjectModal.jsx` (dark/black/white/red glassmorphism):
  - Accessible breadcrumb (`Home / Projects / <DisplayTitle>`).
  - Single `<h1>` with `displayTitle`, `<time dateTime={...}>` formatted via `formatUtcDate`, category badge, GitHub & Live Demo links.
  - Project preview image (`<img>` with `preview/thumbnail.png` -> OpenGraph fallback -> `HiCode` placeholder, explicit `width="1200" height="675"` / `aspect-video`).
  - Overview, Tech Stack tags, Key Features list, and "More Projects" grid linking to up to 3 sibling `/projects/<slug>` pages for internal linking.
- **`Projects.jsx` & `ProjectModal.jsx` integration:** Clicking a card continues to open `ProjectModal` for quick preview, while each card footer (with `e.stopPropagation()`) and modal header exposes a crawlable `<Link to={/projects/${project.slug}}>` ("Case Study") so Googlebot and users reach every `/projects/:slug` URL directly.

### 3.3 `Resume.jsx` (`/resume`)
- Renders a full, crawlable HTML résumé backed by `src/data/profileData.js` targeting `"Madhav Mishra resume"` and `"Madhav Mishra IIIT Nagpur"`, matching `About.jsx`'s aesthetic:
  - Single `<h1>Madhav Mishra — Résumé</h1>`, summary, primary CTAs for **Download PDF** (`/Madhav_Mishra_Resume.pdf` with `download`) and **Google Drive Folder** (`RESUME_URL`), plus an on-demand **Preview PDF** toggle rendering a same-origin `<iframe src="/Madhav_Mishra_Resume.pdf" title="Madhav Mishra Résumé PDF" />` (loaded only when toggled open; compatible with `X-Frame-Options: SAMEORIGIN`).
  - Semantic `<section>` blocks (`<h2>` -> `<h3>`) covering Contact/Profiles, Education (IIIT Nagpur, B.Tech CSE HCI & Gaming Technology, GPA 7.93, coursework), Experience (Henwic Biomedics), Featured Projects (linking to `/projects/<slug>`), Technical Skills, Achievements, and Certifications.
- Linked cleanly from `Footer.jsx` Quick Links, `About.jsx` CTA row, and `madhavKnowledge.js` résumé replies.

### 3.4 `NotFound.jsx` (`*` / `dist/404.html`)
- Renders a themed 404 screen (`<h1>Page Not Found</h1>`) with navigation links back to `/`, `/projects`, `/about`, `/resume`, and `/contact`.
- Renders `<SEO notFound />` emitting `robots: "noindex, follow"` and omitting `<link rel="canonical">`.

---

## 4. Metadata, Open Graph & Schema.org Knowledge Graph

### 4.1 Centralized SEO Resolver (`frontend/src/data/seoConfig.js`)
Exports:
- `SITE_CONFIG`: `{ origin: 'https://www.madhavmishra.me', siteName: 'Madhav Mishra', author: 'Madhav Mishra', githubUsername: 'madhav-gfn', mediumUsername: '@madmishra72', defaultOgImage: '/og-image.png', indexNowKey: '<32-hex-key>' }`.
- `slugify(name)`: deterministic lowercase hyphenated slug helper.
- `toAbsoluteUrl(pathOrUrl)`: resolves relative paths (e.g. `/og-image.png`) to `https://www.madhavmishra.me/...`.
- `resolveRouteSeo(pathname, { projects = [], blogs = [], notFound = false } = {})`:
  - Returns `{ title, description, canonicalUrl, robots, ogType, ogImage, ogImageAlt, keywords, jsonLd }`.
  - Always converts `ogImage` to an absolute URL (`https://www.madhavmishra.me/og-image.png` unless a verified project/blog thumbnail URL is valid `https://`).
  - Sets `canonicalUrl: null` and `robots: 'noindex, follow'` for `404` / unmatched routes; sets exact `https://www.madhavmishra.me<cleanPath>` and `robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'` for all valid routes.

### 4.2 Per-Route Metadata & Schema Mapping
Every valid route emits a unified `@graph` JSON-LD payload referencing canonical `@id` nodes (`https://www.madhavmishra.me/#person`, `https://www.madhavmishra.me/#website`, plus route-specific nodes):

| Route | Title Pattern | Primary Schema Types |
|-------|---------------|----------------------|
| `/` | `Madhav Mishra \| Full-Stack Developer & AI/LLM Engineer` | `ProfilePage`, `Person`, `WebSite`, `BreadcrumbList`, `FAQPage` |
| `/about` | `About Madhav Mishra \| IIIT Nagpur CS, AI/LLM & Systems Engineer` | `ProfilePage`, `Person`, `EducationalOccupationalCredential`, `BreadcrumbList`, `FAQPage` |
| `/projects` | `Projects by Madhav Mishra \| AI Agents, Distributed Systems & Full-Stack` | `CollectionPage`, `ItemList` (`SoftwareSourceCode`), `BreadcrumbList` |
| `/projects/:slug` | `<DisplayTitle> \| Project by Madhav Mishra` | `SoftwareSourceCode`, `BreadcrumbList` |
| `/resume` | `Madhav Mishra Résumé (CV) \| Full-Stack & AI/LLM Engineer` | `ProfilePage`, `WebPage` (linked to `Madhav_Mishra_Resume.pdf`), `BreadcrumbList` |
| `/blogs` | `Engineering Blog \| Madhav Mishra on AI, LLMs & Systems` | `Blog`, `BlogPosting` items (from `generatedBlogs`), `BreadcrumbList` |
| `/contact` | `Contact Madhav Mishra \| Hire Full-Stack & AI/LLM Engineer` | `ContactPage`, `Person`, `BreadcrumbList` |
| `404` / `*` | `Page Not Found \| Madhav Mishra` | `WebPage` (`noindex, follow`, no canonical) |

**Entity Disambiguation (`#person`):**
- Built directly from `src/data/profileData.js`: `name: "Madhav Mishra"`, `alternateName: ["madhav-gfn", "madmishra72", "SmirkingCow"]`, `url`, `image`, `email` (`mailto:madhavmishra763@gmail.com`), `jobTitle`, `alumniOf` (`CollegeOrUniversity`: IIIT Nagpur), `homeLocation` (`Place`: Nagpur, Maharashtra, India), `knowsAbout`, `award`, `hasCredential`, and `sameAs` (`github.com/madhav-gfn`, `linkedin.com/in/madhav-gfn`, `medium.com/@madmishra72`, `leetcode.com/u/SmirkingCow`, `instagram.com/madhav.__mishra`, Oracle Credly sharebadge).

### 4.3 `SEO.jsx`, `renderHeadTags()` & `index.html` Markers
- `seoConfig.js` exports `renderHeadTags(seo, verification = {})` returning the exact `<title>`, `<meta name="description">`, `<meta name="keywords">`, `<meta name="robots">`, conditional `<link rel="canonical">` (omitted if `canonicalUrl === null`), conditional `<meta name="google-site-verification">` / `<meta name="msvalidate.01">` (rendered ONLY when `VITE_GOOGLE_SITE_VERIFICATION` / `VITE_BING_VERIFICATION` is non-empty — zero `%VITE_*%` placeholders in raw HTML), Open Graph tags (`og:type`, `og:site_name`, `og:title`, `og:description`, `og:url` when canonical exists, `og:image`, `og:image:width`, `og:image:height`, `og:image:alt`, `og:locale`), Twitter Card tags (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`), and `<script id="seo-jsonld" type="application/ld+json">`.
- `frontend/index.html` wraps default Home tags inside `<!-- SEO:START -->` and `<!-- SEO:END -->` (so `vite dev` also gets complete Home SEO tags). During build, `prerender.mjs` replaces `<!-- SEO:START -->...<!-- SEO:END -->` using `renderHeadTags(...)` with env verification keys from `loadEnv` / `process.env`.
- `SEO.jsx` reads `useLocation().pathname` (plus optional `{ notFound }` prop) inside `useEffect`, calls `resolveRouteSeo(...)`, and synchronizes `document.title`, all managed `<meta>` tags, `<link rel="canonical">` (removing it when `canonicalUrl === null`), and `<script id="seo-jsonld">` cleanly on client-side navigation without creating duplicate tags.

### 4.4 Branded Social Preview Card (`frontend/public/og-image.png`)
- Generate and commit a crisp `1200x630` PNG `/og-image.png` matching the site's `#000000` background, `#EF4444` red accents, `#FFFFFF` bold display typography (`MADHAV MISHRA`), role subtitle (`Full Stack Developer • AI & LLM Engineer • IIIT Nagpur`), and `www.madhavmishra.me` badge.

---

## 5. Prerendering, Discovery Files, IndexNow & Edge Rules

### 5.1 Prerender Pipeline (`frontend/scripts/prerender.mjs`)
Executed via:
`"build": "node scripts/sync-seo-data.mjs && vite build && vite build --ssr src/entry-server.jsx --outDir dist-ssr && node scripts/prerender.mjs"`

1. Loads env (`loadEnv`), `dist/index.html` template, `dist-ssr/entry-server.js` (`render(url)`), `src/data/generatedProjects.json`, and `src/data/generatedBlogs.json`.
2. Builds the exact flat-file route map:
   - `/` -> `dist/index.html`
   - `/about` -> `dist/about.html`
   - `/projects` -> `dist/projects.html`
   - `/projects/<slug>` -> `dist/projects/<slug>.html` (for every project in `generatedProjects.json`)
   - `/resume` -> `dist/resume.html`
   - `/blogs` -> `dist/blogs.html`
   - `/contact` -> `dist/contact.html`
   - `/404` -> `dist/404.html` (rendered with `notFound: true`)
3. For each route:
   - Calls `render(route)` to generate static body markup.
   - Calls `resolveRouteSeo(route, { projects, blogs, notFound: route === '/404' })` and `renderHeadTags(seo, verification)` to generate the `<head>` block.
   - Replaces `<div id="root"></div>` with `<div id="root">${appHtml}</div>` and replaces `<!-- SEO:START -->...<!-- SEO:END -->` with the route `<head>` block, writing the target flat `.html` file (`fs.mkdir(..., { recursive: true })` for `dist/projects/`).
4. Generates crawler & AI-search discovery files directly into `dist/`:
   - `dist/robots.txt`: allows `*` and explicitly welcomes `Googlebot`, `Bingbot`, `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Applebot`, `DuckDuckBot`; disallows `/api/`; declares `Sitemap: https://www.madhavmishra.me/sitemap.xml`.
   - `dist/sitemap.xml`: valid XML sitemap listing `/`, `/about`, `/projects`, `/projects/<slug>`, `/resume`, `/blogs`, and `/contact` with ISO `<lastmod>`, `<changefreq>`, and `<priority>`. (`/Madhav_Mishra_Resume.pdf` is intentionally omitted from `sitemap.xml` because `/resume` is its declared canonical URL — preventing conflicting canonical vs sitemap signals.)
   - `dist/llms.txt` & `dist/llms-full.txt`: structured Markdown following the `llmstxt.org` spec, generated from `profileData.js`, `generatedProjects.json`, and `generatedBlogs.json`.
   - `dist/rss.xml`: valid RSS 2.0 feed populated from `generatedBlogs.json` (plus portfolio channel metadata fallback when empty).
5. Deletes `dist-ssr/` cleanly after generation (`dist-ssr` is also added to `frontend/.gitignore` and `eslint.config.js` `globalIgnores`).

### 5.2 Manifest & IndexNow
- **`frontend/public/site.webmanifest`:** Defines `name`, `short_name`, `start_url: "/"`, `display: "standalone"`, `theme_color: "#000000"`, `background_color: "#000000"`, and PNG/SVG icons.
- **IndexNow:**
  - `SITE_CONFIG.indexNowKey` holds a static 32-character hex key (`e.g. 9f4c2b8d7a1e4f6c8b3d2a5e9c7f1b4a`), and `frontend/public/<indexNowKey>.txt` contains that exact key so Vercel serves it at `https://www.madhavmishra.me/<indexNowKey>.txt`.
  - `frontend/scripts/ping-indexnow.mjs` (`"seo:ping": "node scripts/ping-indexnow.mjs"`): parses `<loc>` URLs from `dist/sitemap.xml` if present (otherwise falls back to `SITE_CONFIG` core URLs) and POSTs the IndexNow batch payload to `https://api.indexnow.org/indexnow` with clear success/error reporting.

### 5.3 Vercel Canonicalization & Headers (`frontend/vercel.json`)
Replaces the current catch-all `rewrites` (which turned nonexistent paths into HTTP 200 soft-404s) with:
- `"cleanUrls": true` and `"trailingSlash": false` (maps `/about` -> `dist/about.html`, `/projects/<slug>` -> `dist/projects/<slug>.html`, redirects trailing slashes cleanly, and serves `dist/404.html` with HTTP `404` for unknown paths).
- `"redirects"`:
  ```json
  {
    "source": "/:path*",
    "has": [{ "type": "host", "value": "madhavmishra.me" }],
    "destination": "https://www.madhavmishra.me/:path*",
    "statusCode": 301
  }
  ```
- `"headers"`:
  - Global security/SEO headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`).
  - `/Madhav_Mishra_Resume.pdf`: `X-Robots-Tag: all` and `Link: <https://www.madhavmishra.me/resume>; rel="canonical"`.
  - `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/rss.xml`: `Cache-Control: public, max-age=3600, s-maxage=86400`.

---

## 6. Core Web Vitals, SSR Guards & Semantic HTML

1. **Non-Blocking Google Fonts (`App.css` & `index.html`):**
   - Remove `@import url('https://fonts.googleapis.com/...')` from `frontend/src/App.css`.
   - Add `<link rel="preconnect" href="https://fonts.googleapis.com">` and `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` plus non-blocking `<link rel="stylesheet" href="..." media="print" onload="this.media='all'">` and `<noscript><link rel="stylesheet" href="..."></noscript>` in `index.html`.
2. **Icon & Manifest Links (`index.html`):**
   - Replace `<link rel="icon" type="image/svg+xml" href="/favicon.png" />` with `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`, `<link rel="icon" type="image/png" href="/favicon.png" />`, `<link rel="apple-touch-icon" href="/favicon.png" />`, and `<link rel="manifest" href="/site.webmanifest" />`.
3. **Defer Heavy Client-Only Bundles & Hydration-Safe Animations (`App.jsx`, `Home.jsx`, `TargetCursor.jsx`, `ClientOnly.jsx`):**
   - Create `frontend/src/components/ClientOnly.jsx` (`useState(false)` + `useEffect(() => setMounted(true), [])`).
   - Lazy-load `Lanyard` inside `<ClientOnly fallback={<div className="w-full h-full" aria-hidden="true" />}>` + `<Suspense>` so Three.js & Rapier WASM load after initial paint while reserving exact container space (zero CLS).
   - Lazy-load `TargetCursor`, `SkeletonGameOfLife`, and `AskMadhav` inside `<ClientOnly>` in `App.jsx`, and guard `window`/`navigator` in `TargetCursor.jsx`.
   - In `App.jsx`, keep `<AnimatePresence mode="wait">` with `<Routes location={location} key={location.pathname}>` so route transitions animate smoothly on client navigation. To prevent SSR `style="opacity:0"` on initial HTML without locking `AnimatePresence`'s `initial` context across navigations, pages use a small `useFirstPaint()` / `initial={false}` only on the first mount (or omit `opacity: 0` on the top-level page wrapper and hero `<h1>`, keeping smooth `y`/card animations while guaranteeing FCP/LCP text paints immediately at `opacity: 1`).
4. **Semantic HTML & Accessibility:**
   - `Navbar.jsx`: add `aria-label="Primary navigation"` on `<nav>` and `aria-current="page"` on active `<Link>`.
   - `Footer.jsx`: wrap quick links in `<nav aria-label="Footer navigation">`, add `/resume` quick link, and add `target="_blank" rel="noopener noreferrer"` on external social links.
   - `Home.jsx`: add `target="_blank" rel="noopener noreferrer"` on external social links and `width="96" height="96"` / `width="48" height="48"` on quick-action `<img>` icons.
   - `Contact.jsx`: add `target="_blank" rel="noopener noreferrer"` on external social links.
   - `About.jsx`: fix skipped heading levels (`Education` `<h3>` -> `<h2>`; `Achievements` and `Certifications` `<h4>` -> `<h3>`), add semantic `<time>` on periods, and link to `/resume`.
   - `Blogs.jsx` & `ProjectDetail.jsx`: wrap dates in `<time dateTime={...}>` formatted in UTC (`formatUtcDate`).
5. **ESLint Compatibility (`frontend/eslint.config.js` & `frontend/package.json`):**
   - Ensure `globals` and `@eslint/js` are listed in `frontend/package.json` `devDependencies` and installed in `node_modules` so `npm run lint` resolves imports cleanly.
   - Update `globalIgnores(['dist', 'dist-ssr'])`.
   - Add Node environment overrides (`globals: globals.node`) for `scripts/**/*.mjs` and `api/**/*.js`, and exempt `src/entry-server.jsx` / `src/components/SEO.jsx` / `src/data/**` from `react-refresh/only-export-components` where non-component helpers are exported.

---

## 7. Verification Plan

1. **Automated Build & SEO Verification (`frontend/scripts/verify-seo.mjs`, `npm run seo:verify`):**
   - Runs after `npm run build` and asserts exit code `0`.
   - Verifies flat HTML files (`dist/index.html`, `dist/about.html`, `dist/projects.html`, every `dist/projects/<slug>.html`, `dist/resume.html`, `dist/blogs.html`, `dist/contact.html`, `dist/404.html`) exist and contain non-empty `<div id="root">`.
   - For every 200-indexable HTML file: asserts single `<h1>`, non-empty `<title>`, `<meta name="description">`, `<link rel="canonical">` starting with `https://www.madhavmishra.me`, valid absolute `https://` `og:image` (`https://www.madhavmishra.me/og-image.png` on all static routes and valid `https://` URL on dynamic project pages), no `style="opacity:0"` on `<h1>` or its page/hero ancestor wrappers, no literal `%VITE_`, and valid JSON-LD (`JSON.parse`).
   - For `dist/404.html`: asserts `<meta name="robots" content="noindex, follow">` and confirms `<link rel="canonical">` is omitted.
   - Verifies `dist/sitemap.xml` (valid XML containing all canonical routes and excluding `Madhav_Mishra_Resume.pdf`), `dist/robots.txt`, `dist/llms.txt`, `dist/llms-full.txt`, `dist/rss.xml`, `dist/site.webmanifest`, `dist/og-image.png`, and `dist/<indexNowKey>.txt` exist and are non-empty.
2. **Lint & Real-Browser Verification (`vite preview`):**
   - Run `npm run lint` (`eslint .`) with 0 errors.
   - Serve `dist/` via `vite preview` and verify rendered routes (`/`, `/about`, `/projects`, `/projects/<slug>`, `/resume`, `/blogs`, `/contact`, `/nonexistent`) in a real headless/DevTools browser: zero React hydration warnings, zero console errors, 3D Lanyard & `AskMadhav` functioning, and client-side navigation updating `<title>`, canonical URL, and JSON-LD cleanly.
