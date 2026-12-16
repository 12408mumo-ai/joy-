# RAFNA Investments — Responsive Homepage UI

A high-fidelity, responsive homepage design for **RAFNA INVESTMENTS**, a mattress, bedding and household products business in Kamkunji, Nairobi. The single homepage adapts from a 1440px desktop layout to a 390px mobile layout while keeping the same brand identity and content.

## Run locally

```bash
npm run dev
# or
python3 -m http.server 4173 --bind 0.0.0.0
```

Open `http://localhost:4173` and resize the browser to view the desktop and mobile layouts.

### Production build

```bash
npm install
npm run build
npm run preview
```

Vite builds the public homepage and admin dashboard into the git-ignored `dist/` directory. It minifies the stylesheets, emits hashed assets and minifies the classic JavaScript files while preserving their paths and execution order. The output uses relative asset URLs, so it works from a domain root or a subdirectory, and it copies only the runtime-generated optimized image variants. See [`PERFORMANCE.md`](PERFORMANCE.md) for the audit, optimizations and Lighthouse results.

The catalogue admin dashboard is available at `http://localhost:4173/admin/`. See [`admin/README.md`](admin/README.md) for its screens, demo data and Supabase integration notes.

A discreet **Admin** shield link in the public footer opens the dashboard, and the dashboard sidebar includes a **View website** link back to the homepage. These are navigation links only; protect `/admin/` with Supabase Auth in production.

## Brand assets

- `assets/brand/rafna-investments-logo.png` — official full RAFNA INVESTMENTS logo from the supplied upload.
- `assets/brand/rafna-r-mark.png` — official standalone navy/gold bed “R” mark from the supplied upload.
- Only empty white margins were trimmed from the supplied logo files; the artwork itself is unchanged.
- Optimized AVIF/WebP derivatives in `assets/brand/optimized/` are generated from that same official artwork; the design is unchanged.
- The original palette is sampled from the logo: deep navy, white and champagne gold.
- The site also alternates every 10 seconds to a Forest Green + Champagne + Ivory palette; the official logo artwork is never recoloured.

## Editable content

- [`js/content.js`](js/content.js) contains the fallback homepage data and WhatsApp configuration.
- [`js/catalog.js`](js/catalog.js) reads the admin catalogue from the same-origin local demo store, so custom categories with their own images and newly added products appear on the public site. The homepage updates automatically when the admin dashboard is open in another tab.
- The WhatsApp business number is intentionally blank in `js/content.js`. Add it in international format, digits only, before launch (for example, `2547XXXXXXXX`). Until then, buttons open WhatsApp's share flow with a prefilled enquiry message.
- All displayed prices are **sample placeholders for the layout**, not verified RAFNA Investments prices.
- Replace the photorealistic demonstration photography in `assets/images/` with the business's own product photographs before publishing, then regenerate the responsive AVIF/WebP derivatives in `assets/images/optimized/`.

## Included interactions

- Simple Home / Shop / Contact navigation on desktop and a matching mobile slide-down menu.
- Search dialog with product/category filtering and jump-to-result scrolling.
- WhatsApp ordering links with prefilled messages.
- Horizontally scrollable category cards and two-column product cards on mobile.
- Floating WhatsApp button on mobile.
- Reduced-motion and keyboard-focus support.
- Synchronized 10-second colour cycle between the public site and admin dashboard.
- Responsive AVIF/WebP images, explicit dimensions, lazy below-the-fold loading, prioritized hero delivery and image-load fallbacks.

## Files

- `index.html` — complete semantic homepage.
- `styles.css` — desktop, tablet and mobile responsive design system.
- `js/content.js` — replaceable homepage data and WhatsApp configuration.
- `js/app.js` — card rendering, navigation, search and menu behaviour.
- `js/catalog.js` — adapter that maps admin catalogue records to the homepage.
- `js/catalog-seed.js` — shared catalogue configuration and demo seed.
- `index.html` and `admin/index.html` — inline synchronized navy/champagne and forest-green/champagne/ivory colour cycle, avoiding a blocking theme-script request.
- `assets/fonts/` — self-hosted Manrope and Cormorant Garamond fonts with licenses.
- `assets/images/optimized/` and `assets/brand/optimized/` — responsive AVIF/WebP derivatives.
- `vite.config.mjs` — multi-page production build and static-asset minification.
- `PERFORMANCE.md` — performance audit, changes and Lighthouse comparison.
