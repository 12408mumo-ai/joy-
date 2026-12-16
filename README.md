# RAFNA Investments — Product Experience

A high-fidelity, responsive storefront for **RAFNA INVESTMENTS**, a mattress, bedding and household products business in Kamkunji, Nairobi. The preserved homepage now connects to a dedicated shop and individual product pages, while the existing catalogue dashboard manages the same product records. The design keeps the original logo, typography, navy/champagne palette and desktop/tablet/mobile behaviour.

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

Vite builds the homepage, shop, product pages and admin dashboard into the git-ignored `dist/` directory. It minifies the stylesheets, emits hashed assets and minifies the classic JavaScript files while preserving their paths and execution order. The output uses relative asset URLs, so it works from a domain root or a subdirectory, and it copies only the runtime-generated optimized image variants. See [`PERFORMANCE.md`](PERFORMANCE.md) for the audit, optimizations and Lighthouse results.

The catalogue admin dashboard is available at `http://localhost:4173/admin/`. See [`admin/README.md`](admin/README.md) for its screens, demo data and local-storage behaviour. See [`firebase/README.md`](firebase/README.md) for required Firebase setup and the code changes needed to replace the demo backend.

A discreet **Admin** shield link in the public footer opens the dashboard, and the dashboard sidebar includes a **View website** link back to the homepage. These are navigation links only: the dashboard is **not authenticated** in this prototype. Protect `/admin/` with Firebase Auth and admin custom claims before deployment.

## Brand assets

- `assets/brand/rafna-investments-logo.png` — official full RAFNA INVESTMENTS logo from the supplied upload.
- `assets/brand/rafna-r-mark.png` — official standalone navy/gold bed “R” mark from the supplied upload.
- Only empty white margins were trimmed from the supplied logo files; the artwork itself is unchanged.
- Optimized AVIF/WebP derivatives in `assets/brand/optimized/` are generated from that same official artwork; the design is unchanged.
- The original palette is sampled from the logo: deep navy, white and champagne gold.
- The site also alternates every 10 seconds to a Forest Green + Champagne + Ivory palette; the official logo artwork is never recoloured.

## Editable content

- [`js/content.js`](js/content.js) contains the fallback product/category data and WhatsApp configuration.
- [`js/catalog-seed.js`](js/catalog-seed.js) contains the shared normalized product model, stock statuses, mattress sizes/types and WhatsApp message helpers.
- [`js/catalog.js`](js/catalog.js) reads the admin catalogue from the same-origin local demo store, so custom categories, gallery images, prices, options, featured flags and stock updates appear across the homepage, shop and product pages. Public pages update automatically when the admin dashboard is open in another tab.
- The WhatsApp business number is intentionally blank in `js/content.js`. Add it in international format, digits only, before launch (for example, `2547XXXXXXXX`). Until then, buttons open WhatsApp's share flow with a prefilled enquiry message.
- All displayed prices are **sample placeholders for the layout**, not verified RAFNA Investments prices.
- Replace the photorealistic demonstration photography in `assets/images/` with the business's own product photographs before publishing, then regenerate the responsive AVIF/WebP derivatives in `assets/images/optimized/`.

## Included interactions

- Simple Home / Shop / Contact navigation on desktop and a matching mobile slide-down menu.
- Homepage search with keyword results, stock badges and links to individual product pages.
- Combined shop search/filtering by keyword, category, price range, mattress size and mattress type; price/name sorting and clear-all.
- Dedicated `product.html?id=...` pages with a gallery, detailed description, specifications, sizes, variants, stock state, related products and an order CTA.
- All product-order buttons say **Order** only, while their `aria-label`s and WhatsApp messages remain stock-aware.
- WhatsApp order messages include product name, selected size/variant, KSh price and the current product-page URL.
- Three stock states: In Stock, Out of Stock and Available on Request. Out-of-stock products replace normal ordering with a restocking enquiry behind the same **Order** button label.
- Admin add/edit/delete, image/gallery upload, featured/published controls, quick stock updates, sizes, variants, types, keywords and specifications.
- Horizontally scrollable category cards and two-column product cards on mobile.
- Floating WhatsApp button on mobile.
- Reduced-motion and keyboard-focus support.
- Synchronized 10-second colour cycle between the public site and admin dashboard.
- Responsive AVIF/WebP images, explicit dimensions, lazy below-the-fold loading, prioritized hero delivery and image-load fallbacks.

## Current stack and Firebase status

The repository is **static HTML/CSS/vanilla JS**; Vite is only the build tool. There is no React/TypeScript source, Firebase SDK dependency, Auth screen, Firestore query or Cloud Storage upload in the runtime. Catalogue records are stored in `localStorage` under `rafna-admin-catalog-v1`. The product experience was implemented in this existing architecture rather than rebuilding the site or pretending that a live backend exists.

The [`firebase/`](firebase/) directory contains deployment-ready Firestore/Storage rules, composite indexes, Hosting cache headers, a web-config example and [`firebase/README.md`](firebase/README.md). These are setup artifacts, not an active connection. Firebase Auth, Firestore, Storage and an admin custom claim must still be configured and the browser data layer replaced before production. See the final section of [`PRODUCT_EXPERIENCE.md`](PRODUCT_EXPERIENCE.md) for the exact remaining steps.

## Files

- `index.html` — preserved semantic homepage with featured products and search.
- `shop.html` — combined search/filter/sort catalogue.
- `product.html` — dynamic `?id=` product detail page.
- `admin/index.html` — catalogue management dashboard.
- `styles.css` — desktop, tablet and mobile responsive design system.
- `js/content.js` — replaceable fallback product data and WhatsApp configuration.
- `js/site-common.js` — shared public rendering, links, stock labels and WhatsApp helpers.
- `js/app.js` — homepage card rendering, navigation, search and menu behaviour.
- `js/shop.js` and `js/product.js` — shop and product-page interactions.
- `js/catalog.js` — adapter that maps admin catalogue records to the public shape.
- `js/catalog-seed.js` — shared catalogue configuration, normalization helpers and demo seed.
- `index.html` and `admin/index.html` — inline synchronized navy/champagne and forest-green/champagne/ivory colour cycle, avoiding a blocking theme-script request.
- `assets/fonts/` — self-hosted Manrope and Cormorant Garamond fonts with licenses.
- `assets/images/optimized/` and `assets/brand/optimized/` — responsive AVIF/WebP derivatives.
- `vite.config.mjs` — multi-page production build and static-asset minification.
- `firebase/` — Firestore/Storage rules, indexes, hosting config and setup guide.
- `firebase.json` — Firebase Hosting/rules/index deployment mapping.
- `PRODUCT_EXPERIENCE.md` — product-feature implementation and verification summary.
- `PERFORMANCE.md` — performance audit, changes and Lighthouse comparison.
