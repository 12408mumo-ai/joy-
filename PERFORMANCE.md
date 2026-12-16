# RAFNA INVESTMENTS — Website Performance and Responsiveness Optimization

**Date:** 2026-12-15  
**Scope:** Audit and optimize the existing repository in place. No redesign, no rebuild from scratch, and no removal of existing functionality.

## 1. Actual stack and audit method

The brief described a React / Vite / TypeScript / Firebase Auth / Firestore / Firebase Cloud Storage application. The repository was audited first and is actually a **static, multi-page HTML, CSS and vanilla-JavaScript site**:

- Public homepage: `index.html`, `styles.css`, `js/content.js`, `js/catalog.js`, `js/app.js`.
- Admin dashboard: `admin/index.html`, `admin/styles.css`, `admin/js/store.js`, `admin/js/app.js`.
- Catalogue changes are stored in browser `localStorage` under `rafna-admin-catalog-v1`.
- There are no React components, TypeScript source files, Firebase SDK dependencies, Firebase Auth screens, Firestore queries/listeners, Firebase Storage uploads, Firestore/Storage security rules, or Firebase Admin credentials in the repository.
- Vite was therefore added **only as a production build/minification tool**, not as a new application framework.

Consequently, React-specific work such as `React.memo`, `useMemo`, `useCallback`, dynamic imports, component separation and removal of duplicate effects was not applicable. Firestore field selection, `limit()`/`startAfter()` pagination, one-time reads versus listeners, composite indexes and generated Storage thumbnails were also not applicable. No TypeScript errors existed to fix, and no Firebase connectivity/login test could be performed because there is no live backend. No sensitive credentials were added and no sensitive operation was moved client-side.

Audit method:

- Inspected the complete project structure, HTML, CSS, classic scripts, image dimensions/formats, font files, script order, render-blocking resources and localStorage catalogue flow.
- Ran Lighthouse 13.8.0 through headless Chromium against the source server on port 4173 and the production build on port 4174, using mobile emulation (412 × 823, DPR 1.75) and the desktop preset.
- Ran browser checks with Puppeteer for theme synchronization, image selection, catalogue CRUD, search, WhatsApp links, admin navigation, broken-image fallback, console errors, HTTP errors and horizontal overflow at 320, 390, 768, 981 and 1440px.
- Raw Lighthouse JSON and browser-check scripts for this session are in `/tmp/browser-tools/` (`lh-before-*.json`, `lh-final3-*.json`, `lh-final4-*.json`, `final-regression-check.mjs`, `final-response-check.mjs`, `final-visual-check.mjs`, `nested-build-check.mjs`).

PageSpeed Insights and field INP were not available because there is no public deployment or real-user telemetry. Lab Lighthouse does not report INP.

## 2. Prioritized problems identified before changes

| Priority | Problem | Baseline evidence | Why it mattered |
| --- | --- | --- | --- |
| 1 | Full-resolution JPEG/PNG images were delivered for the hero, cards, thumbnails and branding. No AVIF/WebP, `srcset`, `sizes`, or optimized card variants. | Public mobile total transfer **1,749 KiB**; image-delivery insight estimated **1,445 KiB** savings; LCP was **3.2s** and the hero image was the LCP element. | Largest measurable bottleneck, especially on slow mobile connections. |
| 2 | Hero image was not discovered with high priority; a classic `js/theme.js` request and CSS blocked rendering. | Baseline `lcp-discovery-insight` failed `priorityHinted`; render-blocking insight estimated **230ms** for `js/theme.js` and `styles.css`. | Delayed first paint and LCP. |
| 3 | Duplicate seed/theme logic was loaded across public and admin pages, and the public page loaded an admin-only content script. No production build, minification, hashing or code splitting existed. | Unminified CSS **7 KiB**; unused CSS **11 KiB**; public homepage requested `admin/js/content.js` and `js/theme.js`. | Extra requests, duplicated JavaScript and no cacheable fingerprinted output. |
| 4 | Dynamically rendered cards did not use explicit dimensions, lazy loading, responsive sources or an image-error fallback. | No `width`/`height` on generated cards; full-size paths used in search results and admin tables. | CLS risk, unnecessary image bytes and blank/broken images on failure. |
| 5 | Admin image upload lacked a visible processing state and protection against repeated submits while an upload was being prepared. | Code review of `admin/js/app.js`. | Repeated clicks and unclear feedback during file processing. |
| 6 | An early Vite build copied every original asset into `dist/`, produced absolute `/_vite/...` URLs, and preloaded both AVIF and WebP hero variants. | Intermediate `dist/` was **4.5M**; both hero formats appeared in the transfer list; root-only URLs would break subdirectory hosting. | Unnecessary build weight and duplicate image preload traffic. |
| 7 | Deployment cache headers were absent on the local test server. | Baseline cache insight estimated **1,731 KiB** savings because the Python test server returned TTL 0. | Repeat-visit performance could not be measured realistically. |

The original visual identity, layout, colours, typography, official logo, 10-second colour cycle, WhatsApp ordering and local catalogue behaviour were preserved.

## 3. Changes implemented

### 3.1 Images and LCP

- Generated **54 responsive AVIF/WebP variants** in `assets/images/optimized/` for the hero (640/1024/1376px) and eight category/product photographs (160/400/800px), plus **8 optimized logo/mark variants** in `assets/brand/optimized/`.
- Replaced static hero and branding images with `<picture>` elements using `type="image/avif"`, `type="image/webp"`, `srcset` and `sizes`. The original logo artwork was not recoloured or redesigned.
- Added `fetchpriority="high"` and `decoding="async"` to the visible hero image. Repeated A/B runs showed that the high-priority in-markup `<picture>` delivered the same LCP as dual AVIF/WebP preloads while saving approximately **47 KiB**, so the duplicate format preloads were removed.
- Changed `<img>` fallbacks to optimized WebP derivatives instead of full-size original JPEG/PNG files.
- Added responsive `<picture>` helpers to public category/product cards and admin category cards, with explicit `width`, `height`, `loading="lazy"` and `decoding="async"`.
- Tuned public category `sizes` from `60vw` to `55vw`; Lighthouse now selects the 400px AVIF rather than the 800px AVIF on mobile. Final full-audit `image-delivery-insight` is **1** with no oversized-image findings.
- Search results and admin product thumbnails now use 160px WebP derivatives instead of full-resolution photographs.
- Added capture-phase `error` listeners that replace a failed image with a lightweight inline SVG fallback.
- Added `picture { display: contents; }` in both stylesheets and `height: auto` on `.category-card img`; the latter corrected an intermediate regression where explicit `width`/`height` attributes stretched category cards to 1024px tall. Final category cards measure approximately 284 × 298px at 1440px and 220 × 231px at 390px.

### 3.2 Render-blocking resources and script duplication

- Moved the synchronized 10-second navy/gold ↔ Forest Green + Champagne + Ivory theme bootstrap inline into `index.html` and `admin/index.html`, eliminating the blocking `js/theme.js` request. The shared anchor key `rafna-theme-anchor-v1` keeps both pages in phase.
- Replaced `admin/js/content.js` with a shared `js/catalog-seed.js`, so the public page no longer downloads an admin-only script. Both pages load the shared configuration/seed and their own deferred classic scripts.
- Deleted `js/theme.js` and `admin/js/content.js`.
- Added four WOFF2 font preloads with `crossorigin`; CSS uses `font-display: swap`.
- Kept lightweight transitions and the existing reduced-motion support. No artificial loading delay was added.

### 3.3 Production build

- Added `vite`, `esbuild`, `npm run build`, `npm run preview`, `package-lock.json` and `.gitignore`.
- Created `vite.config.mjs` with a two-page Vite build for `index.html` and `admin/index.html`, CSS/JS minification, hashed assets and `base: "./"` for root or subdirectory deployment.
- A small custom plugin preserves classic script paths and execution order, minifies those scripts with esbuild, and copies only the optimized variants constructed at runtime by the catalogue scripts. Vite emits and fingerprints assets referenced directly from HTML/CSS.
- Removed duplicate copies of the original image/font/brand files from `dist/`. Final `dist/` is approximately **1.5M** on disk instead of the intermediate 4.5M, while the measured page transfer is **202 KiB**.
- Verified the relative build at `/site/` and `/site/admin/` in a nested local server: hashed CSS, fonts, AVIF logo, AVIF hero and runtime optimized catalogue images all returned 200 with no broken-image fallbacks.

Vite emits expected nonfatal warnings that classic `<script>` files cannot be bundled without `type="module"`; the custom plugin deliberately copies and minifies those files separately to preserve the existing global-script architecture.

### 3.4 UX and responsiveness

- Added an upload processing state (`is-processing`, `aria-busy`) and a duplicate-upload guard in `admin/js/app.js`.
- Preserved instant local catalogue rendering rather than adding a fake skeleton delay; image space is reserved with explicit dimensions, uploads show feedback, and failed images fall back to an inline placeholder.
- Verified no horizontal overflow at 320, 390, 768, 981 and 1440px across the public homepage, admin categories and admin add-product screens.
- The official brand assets, typography, desktop/mobile rearrangement, mobile menu, search, category filters, WhatsApp CTAs, custom categories/products and cross-tab catalogue synchronization remain intact.

## 4. Files changed

| File | Change |
| --- | --- |
| `index.html` | Inline theme bootstrap; font preloads; responsive `<picture>` hero/branding; high-priority hero; optimized WebP fallbacks; shared seed script; removed blocking/duplicate scripts and duplicate hero preloads. |
| `admin/index.html` | Inline theme bootstrap; font preloads; responsive branding; optimized WebP fallbacks; shared seed script. |
| `styles.css` | `picture { display: contents; }`; `height: auto` for correctly sized category images. |
| `admin/styles.css` | `picture { display: contents; }`; `.upload-zone.is-processing` loading treatment. |
| `js/app.js` | Responsive picture/srcset helpers, optimized search thumbnails, explicit dimensions, lazy decoding, 55vw category sizing, WebP fallback source and inline SVG image-error fallback. |
| `admin/js/app.js` | Optimized thumbnails/previews/category pictures, WebP fallback source, `state.imageProcessing`, upload busy state, duplicate-upload guard and image-error fallback. |
| `js/catalog-seed.js` | New shared catalogue configuration and demo seed; replaces admin-only content script. |
| `js/theme.js` | Deleted; logic inlined to remove a render-blocking request. |
| `admin/js/content.js` | Deleted; replaced by shared seed. |
| `package.json`, `package-lock.json` | Vite/esbuild production build and preview scripts. |
| `vite.config.mjs` | New multi-page, relative-base build with CSS/JS minification, hashed assets and targeted runtime-asset copying. |
| `.gitignore` | Excludes `node_modules/`, `dist/`, caches, logs and virtual environments. |
| `assets/images/optimized/`, `assets/brand/optimized/` | New responsive AVIF/WebP derivatives. |
| `README.md`, `admin/README.md` | Production-build, optimized-asset, theme, fallback and performance notes. |
| `PERFORMANCE.md` | This report. |

`dist/` is generated and git-ignored. No original source images were deleted; they remain available for editing and regeneration.

## 5. Build and test results

### Production build

- `npm run build` succeeds. Final hashed CSS: `main-COXUyaY2.css` and `admin-D6-RNMw3.css`.
- Final `dist/`: approximately **1.5M** on disk; **202 KiB** transferred in the final full Lighthouse audit.
- `node --check` passes for all public/admin source scripts, all minified `dist/` scripts and `vite.config.mjs`.
- CSS brace checks: `styles.css` 286/286; `admin/styles.css` 337/337.
- Nested-subdirectory serving test: no 404s, no failed non-aborted requests and no broken-image fallbacks on `/site/` or `/site/admin/`.

### Browser functionality checks against the production build

- Theme cycle: classic `#071d47` → forest `#123d2e`, with matching `theme-color` metadata; public and admin use the same synchronized anchor.
- Hero: AVIF `hero-bedroom-1024-…avif`, `fetchpriority="high"`, zero image preloads, LCP-discovery insight score **1**.
- Cards: 4 category and 4 product `<picture>` elements; mobile selected 400px AVIF category variants; all images had explicit dimensions; all below-fold card images were lazy; no broken-image fallbacks on a clean load.
- Public page did not request any `admin/js/*` script or `js/theme.js`; the shared `js/catalog-seed.js` did load.
- At the time of this performance audit, the WhatsApp product link used a prefilled `https://api.whatsapp.com/send?...` flow. The current order-request flow uses the centralized official `https://wa.me/254710565055` destination; see [`js/business-config.js`](js/business-config.js).
- Custom category and product appeared on the public site with formatted sample price `KSh 9,999`; search returned `Performance Quilt`; admin routes returned `Dashboard`, `Products`, `Add New Product` and `Product Categories`.
- A deliberately missing product image triggered the inline SVG fallback. The expected 404/console message for that deliberate test was the only HTTP/console error; normal public/admin pages had **no HTTP errors, no non-aborted request failures and no page errors**.
- No horizontal overflow in 15 viewport/page combinations.
- Forest-theme screenshots were captured for the public homepage, category section and admin categories screen; category proportions and branding are visually intact.

Firebase Auth, Firestore connectivity, Firebase Storage upload and Firebase security-rule tests remain **not applicable** to this repository. The local admin product/category flows, image previews, fallback and navigation were tested instead. Supabase is connected to this conversation but off; turn it on in Arena if live Auth, database or storage integration is required — no new connection is needed.

### Lighthouse before / after

Representative Lighthouse 13.8.0 runs, score out of 100; FCP/LCP in seconds:

| View | Before score | Before FCP / LCP / CLS | Final score | Final FCP / LCP / CLS |
| --- | ---: | --- | ---: | --- |
| Source public, mobile | 92 | 1.8 / 3.2 / 0.001 | **100** | **1.2 / 1.6 / 0** |
| Source admin, mobile | 98 | 2.0 / 2.0 / 0 | **100** | **1.3 / 1.3 / 0** |
| Source public, desktop | 100 | 0.5 / 0.8 / 0.001 | **100** | **0.4 / 0.5 / 0** |
| Production `dist/`, public mobile | — | — | **100** | **1.0 / 1.5 / 0** |
| Production `dist/`, admin mobile | — | — | **100** | **0.9 / 0.9 / 0** |
| Production `dist/`, public desktop | — | — | **100** | **0.4 / 0.5 / 0** |

Notes on lab variance: repeated source-admin runs scored 98–100 with LCP 1.2–2.4s; the representative 100 run above is `/tmp/browser-tools/lh-final3-source-admin-1.json`. Final TBT was 0–60ms across repeat runs. Every final measured FCP, LCP and CLS value met the stated targets (performance 90+, FCP ≤1.8s, LCP ≤2.5s, CLS ≤0.1), including the one slower source-admin outlier at 2.4s LCP. TBT is not INP; no field INP measurement was available.

Final full `dist/` diagnostics:

| Audit | Result |
| --- | --- |
| Total transfer | **202 KiB**, `total-byte-weight` score 1 |
| Image delivery | score **1**, no oversized-image findings |
| LCP discovery | score **1** |
| Unminified CSS / unused CSS rules | both score **1** |
| Unsized images | score **1** |
| Render-blocking resources | score 0; estimated **40–100ms** CSS saving across runs |
| Cache insight | score 0; estimated **181–240 KiB** repeat-visit saving from local TTL 0 |

## 6. Remaining issues and recommended next steps

1. **CSS is still render-blocking.** Inlining only the critical above-the-fold CSS or asynchronously loading the remainder could recover the final 40–100ms estimate, but would add build complexity for a small, already-minified 24–29 KiB stylesheet. It was left unchanged to avoid a visual regression.
2. **Cache headers belong to deployment.** The local Python test server returns TTL 0. On production, serve hashed `/_vite/` assets with long immutable `Cache-Control`, use a short TTL for HTML, and enable Brotli/gzip plus HTTP/2 or HTTP/3.
3. **No PageSpeed Insights or field INP data.** A public deployment and real-user monitoring are needed to validate INP ≤200ms under production conditions.
4. **No live backend yet.** There is no Firebase or live Supabase Auth/Firestore/Storage layer to paginate, cache, index or secure. When a backend is connected, add field-limited queries, `limit()`/`startAfter()` pagination, one-time reads where live updates are unnecessary, generated Storage thumbnails, cache-friendly URLs and proper loading/empty/error/skeleton states. Supabase is connected but off; turn it on in Arena before that work.
5. **Skeleton loaders were intentionally not added for the local catalogue.** Records render immediately from `localStorage`; reserved dimensions, upload feedback and image fallbacks provide the needed visual stability without artificial delays. Skeleton cards should be introduced only when a real network fetch exists.
6. **No React/TypeScript-specific results.** There is no React component tree, TypeScript compiler, Firebase Admin credential handling or Firestore/Storage rules in this repository; those checklist items cannot be truthfully reported as tested or optimized.
7. **No deployment, PR, merge or connector write was performed** as part of this optimization work. The optimized files remain in the working tree on the current branch.
