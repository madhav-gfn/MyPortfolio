# SEO & Build-Time SSG Overhaul Design Spec

**Date:** 2026-11-27  
**Canonical Domain:** `https://www.madhavmishra.me` (apex `madhavmishra.me` redirects `301` to `www`)  
**Primary Search Focus:** Personal brand & recruiter queries (`Madhav Mishra`, `Madhav Mishra IIIT Nagpur`, `Madhav Mishra portfolio`, `Madhav Mishra resume`, `Madhav Mishra developer / AI engineer`), plus project and article discovery.  
**Visual Constraint:** Preserve the existing dark/black/white/red visual aesthetic, typography, animations, 3D Lanyard, `AskMadhav` assistant, `TargetCursor`, and `SkeletonGameOfLife` without visual degradation.

---

## 1. Architecture Overview

The current frontend (`frontend/`) is a pure client-side React 19 + Vite SPA whose `index.html` ships an empty `<div id="root"></div>`, lacks metadata/structured data/discovery files, and relies on client-side fetches (`Projects.jsx`, `Blogs.jsx`) before rendering page content.

This design adopts **Vite Build-Time Static Pre-rendering (SSG) + Full SEO & AI-Search Discovery Suite**:

1. **Build-time data snapshotting** (`frontend/scripts/sync-seo-data.mjs`): fetches GitHub repositories and Medium RSS posts during `npm run build` with deterministic local fallbacks so builds never fail offline or under API rate limits.
2. **Dual Vite build + static route rendering** (`frontend/scripts/prerender.mjs` + `frontend/src/entry-server.jsx`): compiles the client bundle (`dist/`) and an SSR entry (`dist-ssr/`), renders every static and dynamic route with `StaticRouter`, injects route-specific `<head>` tags and JSON-LD directly into HTML, and outputs clean route directories (`dist/<route>/index.html`) plus `dist/404.html`.
3. **SSR-safe client hydration** (`frontend/src/main.jsx` + `<ClientOnly>` wrapper): defers browser-only/WebGL components (`Lanyard`, `TargetCursor`, `SkeletonGameOfLife`, `AskMadhav`) until after mount so server HTML matches initial hydration cleanly and improves Core Web Vitals (FCP, LCP, INP).
4. **Crawler & AI-Search discovery artifacts**: emits `robots.txt`, dynamic `sitemap.xml`, `llms.txt`, `llms-full.txt`, `rss.xml`, `site.webmanifest`, branded `1200x630` Open Graph image(s), IndexNow verification key + `ping-indexnow.mjs`, and canonical Vercel edge rules (`frontend/vercel.json`).

---

## 2. Build-Time Data Snapshot Pipeline

### 2.1 Module: `frontend/scripts/sync-seo-data.mjs`
Exports `syncSeoData({ rootDir, logger })` and runs both standalone (`npm run seo:sync`) and automatically at the start of `npm run build`.

**GitHub Projects Sync (`src/data/generatedProjects.json`):**
- Uses `VITE_GITHUB_USERNAME` (defaulting to `madhav-gfn` if unset in CI) and optional `GITHUB_PAT` / `GITHUB_TOKEN` header when present.
- Fetches `https://api.github.com/users/<username>/repos?per_page=100&sort=updated`.
- Filters repositories whose `topics` include `portfolio` or `others` (case-insensitive).
- For each repo, fetches `languages_url` and `https://raw.githubusercontent.com/<username>/<repo>/main/preview/project.json` (with 5-second request timeout).
- Merges with `src/data/projectOverrides.js` (`getProjectOverride(repo.name)`), normalizing each item with:
  - `id`, `slug` (`slugify(repo.name)` — lowercase ASCII hyphenated slug, deduplicated if collisions occur), `title` (repo name), `displayTitle`, `description`, `techStack`, `features`, `topics`, `category` (`'featured'` if topic `portfolio` else `'other'`), `github`, `liveDemo`, `createdAt`, `updatedAt`, `thumbnail`.
- **Fallback behavior:** If GitHub API returns non-2xx or times out:
  1. Reuse existing non-empty `src/data/generatedProjects.json` if present on disk.
  2. Otherwise synthesize a deterministic baseline list from `projectOverrides.js` entries (`slugify(key)`), marking them `category: 'featured'` for core resume projects and `'other'` for the remainder so `/projects` and `/projects/:slug` always pre-render complete content.

**Medium Blog Sync (`src/data/generatedBlogs.json`):**
- Uses `VITE_MEDIUM_USERNAME` (defaulting to `@madmishra72`).
- Fetches `https://medium.com/feed/<handle>` with a standard desktop browser `User-Agent` and parses RSS `<item>` nodes into `{ id, slug, title, link, author, pubDate, categories, contentHtml, text, excerpt, thumbnail, readingMinutes }`.
- **Fallback behavior:** If Medium blocks, errors, or times out, reuse existing `src/data/generatedBlogs.json` if present, otherwise write `[]`.

### 2.2 Runtime Integration
- **`Projects.jsx`:** Initializes state directly from `generatedProjects` (`isLoading = false` when non-empty). Runs an optional background refresh in `useEffect` only when `VITE_GITHUB_USERNAME` is set; if background refresh fails (e.g., 403 rate limit), preserves snapshot data silently instead of replacing the page with an error screen.
- **`Blogs.jsx`:** Initializes `posts` directly from `generatedBlogs`. Refreshes silently via `fetchMediumPosts` in `useEffect`; if snapshot is non-empty and live fetch fails, keeps snapshot articles visible instead of replacing them with an error block.

---

## 3. Routes & Page Designs

### 3.1 Route Inventory
All existing routes remain intact alongside new indexable detail routes:
- `/` — `Home`
- `/about` — `About`
- `/projects` — `Projects`
- `/projects/:slug` — `ProjectDetail` (new)
- `/resume` — `Resume` (new)
- `/blogs` — `Blogs`
- `/contact` — `Contact`
- `*` — `NotFound` (new, prerendered to `dist/404.html`)

### 3.2 `ProjectDetail.jsx` (`/projects/:slug`)
- Looks up the project from `generatedProjects` by `slug` (or case-insensitive `title` fallback). If absent, renders `<NotFound />`.
- Fetches optional `preview/project.json` on the client if features were not already captured in the snapshot.
- Renders matching black/white/red glassmorphism styling:
  - Breadcrumb trail (`Home / Projects / <DisplayTitle>`).
  - Single `<h1>` with `displayTitle`, publish/update `<time>`, category badge (`Featured` / `Project`), GitHub & Live Demo CTA buttons.
  - Project thumbnail (`<img>` with `preview/thumbnail.png` → GitHub OpenGraph fallback → `HiCode` placeholder, explicit `width`/`height` / `aspect-video`).
  - Full description, Tech Stack pills, Key Features list, and "More Projects" grid linking internally to up to 3 sibling `/projects/<slug>` pages for crawl depth.
- **`Projects.jsx` integration:** Preserves card click -> `ProjectModal` quick-preview UX while adding a crawlable `<Link to={/projects/${project.slug}}>` ("Case Study" / modal header link + card footer link with `e.stopPropagation()`) so crawlers discover every `/projects/:slug` URL directly in static HTML.

### 3.3 `Resume.jsx` (`/resume`)
- Provides a full, crawler-indexable HTML representation of Madhav Mishra's résumé tailored to `"Madhav Mishra resume"` and `"Madhav Mishra IIIT Nagpur"`, styled identically to `About.jsx`:
  - Top bar with `<h1>Madhav Mishra — Résumé</h1>`, summary, Download PDF (`/Madhav_Mishra_Resume.pdf` with `download`), and Open Google Drive (`RESUME_URL`) CTAs, plus an on-demand toggle to show/hide the embedded PDF viewer (`<iframe>` loaded only when toggled on so initial page load stays fast).
  - Semantic `<section>` blocks (`<h2>` / `<h3>`) for Contact/Links, Education (IIIT Nagpur, B.Tech CSE HCI & Gaming Technology, GPA 7.93, coursework), Experience (Henwic Biomedics), Key Projects (each linking to `/projects/<slug>`), Technical Skills, Achievements, and Certifications.
- Linked cleanly from `Footer.jsx` Quick Links, `About.jsx` hero action row, and `madhavKnowledge.js` résumé responses so `Navbar` stays uncluttered while crawlers and users find `/resume` from every page.

### 3.4 `NotFound.jsx` (`*` / `dist/404.html`)
- Renders a themed 404 screen (`<h1>Page Not Found</h1>`) with navigation links back to `/`, `/projects`, `/about`, `/resume`, and `/contact`.
- Sets `<meta name="robots" content="noindex, follow">` via `SEO`.

---

## 4. Metadata, Open Graph & Schema.org Knowledge Graph

### 4.1 Centralized SEO Resolver (`frontend/src/data/seoConfig.js`)
Exports:
- `SITE_CONFIG`: canonical origin (`https://www.madhavmishra.me`), site name (`Madhav Mishra`), full name, job title, email (`madhavmishra763@gmail.com`), location (`Nagpur, Maharashtra, India`), institution (`Indian Institute of Information Technology, Nagpur`), social URLs (`github.com/madhav-gfn`, `linkedin.com/in/madhav-gfn`, `medium.com/@madmishra72`, `leetcode.com/u/SmirkingCow`, `instagram.com/madhav.__mishra`, Oracle badge URL), and default OG image (`/og-image.png`, `1200x630`).
- `slugify(name)`: deterministic URL slug generator shared by `sync-seo-data.mjs`, `Projects.jsx`, `ProjectDetail.jsx`, and `prerender.mjs`.
- `resolveRouteSeo(pathname, { projects, blogs })`: returns `{ title, description, canonicalUrl, robots, ogType, ogImage, ogImageAlt, keywords, jsonLd }`.

### 4.2 Per-Route Metadata & Schema Mapping
Every route emits a unified `@graph` JSON-LD payload referencing canonical `@id` nodes (`https://www.madhavmishra.me/#person`, `https://www.madhavmishra.me/#website`, plus page-specific nodes):

| Route | Title Pattern | Primary Schema Types |
|-------|---------------|----------------------|
| `/` | `Madhav Mishra \| Full-Stack Developer & AI/LLM Engineer` | `ProfilePage`, `Person`, `WebSite`, `BreadcrumbList`, `FAQPage` |
| `/about` | `About Madhav Mishra \| IIIT Nagpur CS, AI/LLM & Systems Engineer` | `ProfilePage`, `Person`, `EducationalOccupationalCredential`, `BreadcrumbList`, `FAQPage` |
| `/projects` | `Projects by Madhav Mishra \| AI Agents, Distributed Systems & Full-Stack` | `CollectionPage`, `ItemList` (`SoftwareSourceCode`), `BreadcrumbList` |
| `/projects/:slug` | `<DisplayTitle> \| Project by Madhav Mishra` | `SoftwareSourceCode` / `WebPage`, `BreadcrumbList` |
| `/resume` | `Madhav Mishra Résumé (CV) \| Full-Stack & AI/LLM Engineer` | `ProfilePage`, `WebPage` (`DigitalDocument` link to PDF), `BreadcrumbList` |
| `/blogs` | `Engineering Blog \| Madhav Mishra on AI, LLMs & Systems` | `Blog`, `BlogPosting` items (from `generatedBlogs`), `BreadcrumbList` |
| `/contact` | `Contact Madhav Mishra \| Hire Full-Stack & AI/LLM Engineer` | `ContactPage`, `Person`, `BreadcrumbList` |
| `404` | `Page Not Found \| Madhav Mishra` | `WebPage` (`noindex, follow`) |

**Entity Disambiguation (`#person`):**
- Includes `name: "Madhav Mishra"`, `alternateName: ["madhav-gfn", "madmishra72", "SmirkingCow"]`, `url`, `image`, `email` (`mailto:madhavmishra763@gmail.com`), `jobTitle`, `alumniOf` (`CollegeOrUniversity`: IIIT Nagpur), `homeLocation` (`Place`: Nagpur, Maharashtra, India), `knowsAbout` (core languages, frameworks, AI/LLM/RAG, distributed systems), `award` (3 competition wins), `hasCredential` (3 certifications), and `sameAs` (all verified profile links).
- Optional phone number is kept visible on `/contact` and `/resume` UI without forcing it into global schema unless explicitly desired, reducing scraper exposure while keeping recruiter access easy.

### 4.3 `SEO.jsx` Component & `index.html` Markers
- `frontend/index.html` wraps default home meta/OG/Twitter/JSON-LD tags inside `<!-- SEO:START -->` and `<!-- SEO:END -->`, plus optional build-time verification tags (`VITE_GOOGLE_SITE_VERIFICATION`, `VITE_BING_VERIFICATION`).
- `SEO.jsx` receives `{ title, description, canonicalPath, robots, ogType, ogImage, ogImageAlt, jsonLd }` (or resolves via `resolveRouteSeo`) and synchronizes `document.title`, `<meta>`, `<link rel="canonical">`, and `<script id="seo-jsonld" type="application/ld+json">` inside `useEffect` on client-side navigation.
- During SSR prerendering, `prerender.mjs` replaces `<!-- SEO:START -->...<!-- SEO:END -->` with the exact resolved head block for that route, preventing duplicate tags during hydration.

### 4.4 Branded Social Preview Card (`public/og-image.png`)
- Generate and commit a crisp `1200x630` PNG `/og-image.png` matching the site's `#000000` background, `#EF4444` red accents, `#FFFFFF` bold display typography (`MADHAV MISHRA`), role subtitle (`Full Stack Developer • AI & LLM Engineer • IIIT Nagpur`), and `www.madhavmishra.me` badge.

---

## 5. Prerendering, Discovery Files, IndexNow & Edge Rules

### 5.1 Prerender Pipeline (`frontend/scripts/prerender.mjs`)
Executed by `"build": "node scripts/sync-seo-data.mjs && vite build && vite build --ssr src/entry-server.jsx --outDir dist-ssr && node scripts/prerender.mjs"`:
1. Loads the built client `dist/index.html` template and SSR `render(url)` from `dist-ssr/entry-server.js`.
2. Builds the full route list: `/`, `/about`, `/projects`, `/resume`, `/blogs`, `/contact`, every `/projects/<slug>` from `generatedProjects.json`, and `/404`.
3. For each route:
   - Calls `render(route)` to produce the body HTML inside `<div id="root">`.
   - Calls `resolveRouteSeo(route, { projects, blogs })` to render the `<head>` SEO block (`<title>`, `<meta>`, `<link rel="canonical">`, OG/Twitter tags, `<script type="application/ld+json">`).
   - Injects both into the HTML template and writes `dist/index.html` (for `/`), `dist/404.html` (for `/404`), and `dist/<route>/index.html` (for all other routes).
4. Generates crawler & AI-search files directly into `dist/`:
   - `dist/robots.txt`: allows `User-agent: *` and explicitly welcomes `Googlebot`, `Bingbot`, `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Applebot`, `DuckDuckBot`; disallows `/api/`; declares `Sitemap: https://www.madhavmishra.me/sitemap.xml`.
   - `dist/sitemap.xml`: valid XML sitemap listing all canonical routes, every `/projects/<slug>`, and `/Madhav_Mishra_Resume.pdf`, with ISO `<lastmod>`, `<changefreq>`, and `<priority>`.
   - `dist/llms.txt` & `dist/llms-full.txt`: structured Markdown following the `llmstxt.org` specification summarizing Madhav Mishra's identity, links, education, experience, projects, skills, awards, certifications, and Medium writing.
   - `dist/rss.xml`: valid RSS 2.0 feed populated from `generatedBlogs.json` (plus portfolio link fallback if Medium is empty).
5. Removes temporary `dist-ssr/` directory after generation (`dist-ssr` also added to `frontend/.gitignore`).

### 5.2 Manifest & IndexNow
- **`frontend/public/site.webmanifest`:** Defines `name`, `short_name`, `theme_color: "#000000"`, `background_color: "#000000"`, and PNG/SVG icons.
- **IndexNow:**
  - Committed verification key file `frontend/public/<indexnow-key>.txt` (hex key matching `SITE_CONFIG.indexNowKey`).
  - `frontend/scripts/ping-indexnow.mjs` (`"seo:ping": "node scripts/ping-indexnow.mjs"`): reads URLs from `dist/sitemap.xml` (or route list) and POSTs JSON payload to `https://api.indexnow.org/indexnow` so Bing, Yandex, and ChatGPT Search ecosystems re-crawl immediately after deploys.

### 5.3 Vercel Canonicalization & Headers (`frontend/vercel.json`)
Replaces the current catch-all `rewrites` (which turned 404s into HTTP 200 soft-404s) with:
- `"cleanUrls": true` and `"trailingSlash": false` (so Vercel maps `/about` -> `dist/about/index.html`, redirects `/about/` -> `/about`, and serves `dist/404.html` with true HTTP `404` status for unknown paths).
- `"redirects"`: `301` host redirect from `madhavmishra.me` (`has: [{ "type": "host", "value": "madhavmishra.me" }]`) to `https://www.madhavmishra.me/:path*`.
- `"headers"`:
  - Global security/SEO headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`).
  - `/Madhav_Mishra_Resume.pdf`: `X-Robots-Tag: all` and `Link: <https://www.madhavmishra.me/resume>; rel="canonical"`.
  - `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/rss.xml`: clean `Content-Type` and short edge cache (`public, max-age=3600, s-maxage=86400`).

---

## 6. Core Web Vitals, SSR Guards & Semantic HTML

1. **Render-Blocking Font Fix (`App.css` & `index.html`):**
   - Remove `@import url('https://fonts.googleapis.com/...')` from `frontend/src/App.css`.
   - Add `<link rel="preconnect" href="https://fonts.googleapis.com">` and `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` plus non-blocking Google Fonts `<link rel="stylesheet">` (or `preload` + `stylesheet`) in `index.html`.
2. **Icon Fix (`index.html`):**
   - Replace `<link rel="icon" type="image/svg+xml" href="/favicon.png" />` with separate `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`, `<link rel="icon" type="image/png" href="/favicon.png" />`, `<link rel="apple-touch-icon" href="/favicon.png" />`, and `<link rel="manifest" href="/site.webmanifest" />`.
3. **Defer Heavy Client-Only Bundles (`App.jsx`, `Home.jsx`, `TargetCursor.jsx`, `SkeletonGameOfLife.jsx`, `AskMadhav.jsx`):**
   - Create `frontend/src/components/ClientOnly.jsx` (`useState(false)` + `useEffect(() => setMounted(true), [])`).
   - Lazy-load `Lanyard` inside `<ClientOnly fallback={<div className="w-full h-full" aria-hidden="true" />}>` + `<Suspense>` so Three.js & Rapier WASM never block initial HTML/FCP/LCP and SSR renders identical placeholder dimensions (zero CLS).
   - Lazy-load `TargetCursor`, `SkeletonGameOfLife`, and `AskMadhav` inside `<ClientOnly>` in `App.jsx` and guard `window`/`navigator` references in `TargetCursor.jsx`.
   - Ensure hero `<h1>` and initial text in `Home.jsx`, `About.jsx`, `Projects.jsx`, `Blogs.jsx`, `Contact.jsx`, `ProjectDetail.jsx`, and `Resume.jsx` render at `opacity: 1` on initial SSR load (`<AnimatePresence initial={false} mode="wait">` and avoiding `initial={{ opacity: 0 }}` on primary above-the-fold `<h1>`/page containers) while keeping motion animations on client navigation and secondary cards.
4. **Semantic HTML & Accessibility:**
   - `Navbar.jsx`: add `aria-label="Primary navigation"` on `<nav>` and `aria-current="page"` on active `<Link>`.
   - `Footer.jsx`: add `aria-label="Footer navigation"` on quick-links `<nav>`, `target="_blank" rel="noopener noreferrer"` on external social links.
   - `Home.jsx`: add `target="_blank" rel="noopener noreferrer"` on external social links, explicit `width`/`height` on quick-action `<img>` icons.
   - `About.jsx`: fix skipped heading levels (`Education` `<h3>` -> `<h2>` with institution/degree hierarchy; `Achievements` and `Certifications` `<h4>` -> `<h3>`), add semantic `<time>` where dates appear, and link to `/resume`.
   - `Blogs.jsx`: wrap dates in `<time dateTime={...}>`.

---

## 7. Verification Plan

1. **Automated Unit/Integration Checks (`scripts/verify-seo.mjs`):**
   - Run `npm run build` and verify exit code `0`.
   - Assert every expected route (`dist/index.html`, `dist/about/index.html`, `dist/projects/index.html`, `dist/projects/<slug>/index.html`, `dist/resume/index.html`, `dist/blogs/index.html`, `dist/contact/index.html`, `dist/404.html`) exists and contains non-empty `<div id="root">`, a single `<h1>`, route-specific `<title>`, `<meta name="description">`, `<link rel="canonical">` starting with `https://www.madhavmishra.me`, valid JSON-LD (`JSON.parse`), and `og:image`.
   - Assert `dist/404.html` contains `noindex`.
   - Assert `dist/sitemap.xml` is valid XML listing all canonical URLs and `/Madhav_Mishra_Resume.pdf`, and `dist/robots.txt`, `dist/llms.txt`, `dist/llms-full.txt`, `dist/rss.xml`, `dist/site.webmanifest`, and `dist/og-image.png` exist and are non-empty.
2. **Lint & Browser Verification:**
   - Run `npm run lint` (`eslint .`) cleanly.
   - Serve the built `dist/` via `vite preview` and verify rendered routes in a real browser (no React hydration warnings, no console errors, visual layout & 3D Lanyard intact, `AskMadhav` working, client-side navigation updating `<title>` / canonical / JSON-LD).
