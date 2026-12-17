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

Vite builds the homepage, shop, product pages, contact page and admin dashboard into the git-ignored `dist/` directory. It minifies the stylesheets, emits hashed assets and minifies the classic JavaScript files while preserving their paths and execution order. The output uses relative asset URLs, so it works from a domain root or a subdirectory, and it copies only the runtime-generated optimized image variants. See [`PERFORMANCE.md`](PERFORMANCE.md) for the audit, optimizations and Lighthouse results.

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

- [`js/content.js`](js/content.js) contains replaceable fallback product/category data.
- [`js/business-config.js`](js/business-config.js) is the single source for Rafna Investments’ official phone/WhatsApp number, email, location, Maps directions URL and business name.
- [`js/catalog-seed.js`](js/catalog-seed.js) contains the shared normalized product model, stock statuses, mattress sizes/types and WhatsApp message helpers.
- [`js/catalog.js`](js/catalog.js) reads the admin catalogue from the same-origin local demo store, so custom categories, gallery images, prices, options, featured flags and stock updates appear across the homepage, shop and product pages. Public pages update automatically when the admin dashboard is open in another tab.
- All WhatsApp buttons and order/enquiry drafts route through the official `https://wa.me/254710565055` destination generated from `js/business-config.js`.
- All displayed prices are **sample placeholders for the layout**, not verified RAFNA Investments prices.
- Replace the photorealistic demonstration photography in `assets/images/` with the business's own product photographs before publishing, then regenerate the responsive AVIF/WebP derivatives in `assets/images/optimized/`.

## Included interactions

- Simple Home / Shop / Contact navigation on desktop and a matching mobile slide-down menu.
- Homepage search with keyword results, stock badges and links to individual product pages.
- Combined shop search/filtering by keyword, category, price range, mattress size and mattress type; price/name sorting and clear-all.
- Dedicated `product.html?id=...` pages with a gallery, detailed description, specifications, sizes, variants, stock state, related products and an order CTA.
- All product-order buttons say **Order** only. The quick-order form asks only for the customer’s phone number and order method (Shop Pickup or Delivery); the selected product and quantity are included automatically when available.
- Product-page size/variant selections carry into the WhatsApp draft. Delivery location is shared later in WhatsApp; pickup requests no address. The customer reviews and sends the draft; Rafna Investments confirms availability and any order separately.
- Three stock states: In Stock, Out of Stock and Available on Request. The WhatsApp draft retains stock-aware restock/availability wording.
- Dedicated `contact.html` with clickable phone, WhatsApp, email and Google Maps directions plus a customer-enquiry form. Public headers, footers and product support areas reuse the same contact config.
- Admin add/edit/delete, image/gallery upload, featured/published controls, quick stock updates, sizes, variants, types, keywords and specifications.
- Horizontally scrollable category cards and two-column product cards on mobile.
- Floating WhatsApp support shortcut on desktop and mobile.
- Reduced-motion and keyboard-focus support.
- Synchronized 10-second colour cycle between the public site and admin dashboard.
- Responsive AVIF/WebP images, explicit dimensions, lazy below-the-fold loading, prioritized hero delivery and image-load fallbacks.

## Current stack and Firebase status

The repository is **static HTML/CSS/vanilla JS**; Vite is only the build tool. There is no React/TypeScript source, Firebase SDK dependency, Auth screen, Firestore query or Cloud Storage upload in the runtime. Catalogue records are stored in `localStorage` under `rafna-admin-catalog-v1`. Product browsing and customer order/enquiry drafts run in the browser; order details are not stored or confirmed by a backend. WhatsApp opens a prefilled draft for the customer to review and send, and Rafna Investments confirms the order separately. The experience uses this existing architecture rather than rebuilding the site or pretending that a live backend exists.

The [`firebase/`](firebase/) directory contains deployment-ready Firestore/Storage rules, composite indexes, Hosting cache headers, a web-config example and [`firebase/README.md`](firebase/README.md). These are setup artifacts, not an active connection. Firebase Auth, Firestore, Storage and an admin custom claim must still be configured and the browser data layer replaced before production. An alternative Supabase/PostgreSQL catalogue schema is available in [`supabase/schema.sql`](supabase/schema.sql), with setup notes in [`supabase/README.md`](supabase/README.md); it is also a schema only, not an active connection. See the final section of [`PRODUCT_EXPERIENCE.md`](PRODUCT_EXPERIENCE.md) for the Firebase integration steps.

## Files

- `index.html` — preserved semantic homepage with featured products and search.
- `shop.html` — combined search/filter/sort catalogue.
- `product.html` — dynamic `?id=` product detail page.
- `contact.html` — official business contact details and customer enquiry form.
- `admin/index.html` — catalogue management dashboard.
- `styles.css` — desktop, tablet and mobile responsive design system.
- `js/content.js` — replaceable fallback product data.
- `js/business-config.js` — centralized public business contact and directions details.
- `js/site-common.js` — shared public rendering, contact hydration, links, stock labels and WhatsApp helpers.
- `js/order-flow.js` — multi-product order-request composer and customer enquiry-to-WhatsApp flow.
- `js/app.js` — homepage card rendering, navigation, search and menu behaviour.
- `js/shop.js`, `js/product.js` and `contact.html` — shop, product and contact-page interactions.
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
