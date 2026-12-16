# RAFNA Investments — Product Experience Development

## Implementation approach

The repository was inspected before any changes. It is a **static multi-page HTML/CSS/vanilla-JavaScript site** using a shared `localStorage` catalogue and Vite only as a build tool. It contains no React/TypeScript components, Firebase SDK, Firebase Auth screen, Firestore query layer or Cloud Storage upload implementation. The requested product experience was therefore added to the existing architecture: the homepage design, branding, navigation, typography, colours, theme cycle, image pipeline and admin routes were preserved and reused. No duplicate product database or parallel component tree was created.

A live backend was **not fabricated**. Firebase Auth/Firestore/Storage requirements are documented in [`firebase/README.md`](firebase/README.md), with deployable rules/indexes/config artifacts. Those files describe the remaining production integration, not an active connection.

## Features implemented

### Public product experience

- `shop.html`, `product.html` and `contact.html` are first-class pages in the Vite build.
- Every published product has a dynamic `product.html?id=...` page with:
  - name, KSh price, detailed description and category;
  - a responsive main image plus thumbnail gallery using AVIF/WebP variants;
  - specifications and selectable sizes/variants;
  - an explicit stock badge and stock-specific guidance;
  - a prominent **Order** CTA that opens the order-request composer and then WhatsApp;
  - related/recommended products from the same shared catalogue.
- All product-order buttons display the single word **Order**. Descriptive `aria-label`s and stock-specific WhatsApp messages preserve the underlying behaviour for screen-reader users and shop staff.
- The quick-order form asks only for the customer’s phone number and order method (Shop Pickup or Delivery). It automatically includes the selected product, quantity and any product-page size/variant already chosen. Delivery location is left for WhatsApp; pickup does not ask for an address.
- Out-of-stock products still prepare restocking enquiries; available-on-request products request availability. Their visible button text remains **Order**, with descriptive accessibility labels and stock-specific message text.
- The homepage featured cards and search results link to product pages and show stock badges. Category cards link to a pre-filtered shop URL. The hero **Shop Now** CTA and Shop links open `shop.html`; Contact links open the homepage Contact Us section or `contact.html`.
- The search icon on the shop and product pages focuses the shop's search field; the homepage keeps its existing live search overlay.

### Official contact information and order requests

- `js/business-config.js` is the single source of truth for Rafna Investments, phone/WhatsApp `+254 710 565055`, `rafnainvestment@gmail.com`, the Kamkunji/Gikomba address and Google Maps directions URL.
- Every public page hydrates clickable `tel:`, `mailto:`, directions and WhatsApp links from that config. Contact details appear in the dedicated `contact.html` page, homepage Contact Us section, public footers, mobile menu and product-page support block. The floating WhatsApp support shortcut is visible on desktop and mobile.
- Product **Order** buttons open a responsive quick-order dialog with exactly two customer inputs: phone number and order method (Shop Pickup or Delivery). The selected product, existing quantity (default one) and any already-selected size/variant are summarized and included automatically; no name, email, delivery-address or instruction fields are shown.
- The form generates an encoded `https://wa.me/254710565055?text=...` draft using the simple order message. Delivery asks the customer to share their location later in WhatsApp; Shop Pickup adds no address prompt.
- If an existing shopping/cart context supplies multiple items or quantities, the order draft includes them automatically. Out-of-stock and available-on-request products keep their restocking/availability wording.
- This is a client-side request composer, not a transaction/order database. Opening WhatsApp does not submit or confirm an order; the customer reviews and sends the message, and Rafna Investments confirms availability and order details separately. Order details are not stored by the website.
- The contact form similarly creates a customer-enquiry draft for WhatsApp review and sending. Phone, email and Google Maps links remain available as alternatives.

### Combined search and filtering

`js/shop.js` keeps one normalized product list and applies all filters together, with URL query state:

- live keyword matching against name, description, category, keywords, sizes, types, variants and specifications;
- category, minimum price, maximum price, mattress size and mattress type;
- featured ordering, price low→high, price high→low and name A→Z;
- **Clear all**, a friendly no-match state and a live result count;
- stock-aware product cards and CTAs;
- filters are restored from URL parameters, e.g. `shop.html?category=mattresses&type=Spring`;
- public pages listen for `rafna:catalog-updated` so admin edits in another tab appear immediately.

### Stock management

Three shared statuses are defined once in `js/catalog-seed.js`: `In Stock`, `Out of Stock`, and `Available on Request`. The admin products table/cards have quick stock selects and featured checkboxes. Stock badges appear on homepage cards, homepage search results, shop cards and product-detail pages. The same `RAFNA_PRODUCT_UTILS` helpers determine badges, labels and WhatsApp CTA modes consistently across pages.

### Admin catalogue

`admin/js/store.js` and `admin/js/app.js` now support:

- add, edit and delete products and categories (existing routes retained);
- prices, published/featured flags, stock status, sizes, mattress types, variants, keywords and specifications;
- one main image plus up to five gallery images with drag-and-drop/browse, processing feedback, preview and removal;
- existing browser-side image resizing and SVG fallback retained for the local demo;
- quick stock/featured updates directly from the products list;
- cross-tab catalogue events for immediate public-page updates;
- existing validation, pagination, loading states, toasts, delete confirmations and mobile layouts preserved.

The misleading sidebar text “Secure admin session / Supabase Auth ready” was corrected to “Local demo session / Browser storage only.”

## Files changed or added

### Public pages and styles

- `index.html` — added `js/site-common.js`, linked Shop/Home/Contact navigation to real shop/home URLs, added shared icons, preserved hero and design.
- `shop.html` — semantic shop page with combined filters, sort, result count, no-match state and shared header/footer/sprite/theme.
- `contact.html` — official contact channels, map directions and WhatsApp enquiry form.
- `product.html` — new dynamic product-page shell with shared header/footer/sprite/theme and related-products section.
- `styles.css` — new shop/product/gallery/spec/stock/form-control CSS with desktop, tablet and mobile breakpoints; no redesign of the homepage.
- `js/business-config.js` — one centralized source for official name, phone/WhatsApp, email, physical location and directions.
- `js/site-common.js` — shared responsive pictures, contact hydration, image fallback, WhatsApp URLs, product/shop URL builders, stock badges, CTA helpers, mobile menu and header behaviour.
- `js/order-flow.js` — minimal phone/order-method quick-order form with automatic product/quantity inclusion and customer-enquiry WhatsApp drafts.
- `js/catalog-seed.js` — single normalized product model, stock statuses, mattress sizes/types, richer seed data and shared WhatsApp/spec/list helpers.
- `js/content.js` — normalized fallback products with gallery images, numeric prices, specs, sizes/types/variants/keywords, stock status, featured/published flags and links.
- `js/catalog.js` — local adapter mapping admin records to the same public product shape; related/featured helpers and cross-tab refresh events.
- `js/app.js` — homepage featured cards/search results now show stock badges, use stock-aware CTAs and link to product pages.
- `js/shop.js` — combined search/filter/sort module with URL state.
- `js/product.js` — gallery, options, specifications, stock-aware order trigger, support contact details, related products and not-found state.
- `vite.config.mjs` — includes `shop`, `product` and `contact` HTML inputs.

### Admin

- `admin/index.html` — corrected the local-demo session note.
- `admin/js/store.js` — normalized CRUD plus `updateStockStatus`, `setFeatured` and `setPublished`.
- `admin/js/app.js` — expanded form/table/card rendering, gallery upload/preview/removal, quick stock/featured handlers, new-field persistence and checkbox handling.
- `admin/styles.css` — stock badges, quick-edit controls, checkboxes, field hints and gallery management styles.

### Firebase/deployment artifacts

- `firebase.json` — Hosting, Firestore and Storage deployment mapping plus cache headers.
- `firebase/firestore.rules` — public reads of published products, admin-only writes via `admin == true` custom claim.
- `firebase/storage.rules` — public image reads and admin-only 5 MB JPG/PNG/WebP writes under `product-images/`.
- `firebase/firestore.indexes.json` — composite indexes for published + category/price/featured/addedAt queries.
- `firebase/firebase-config.example.js` — placeholder web config; copy to `js/firebase-config.js` (now git-ignored).
- `firebase/README.md` — full data model, query guidance, Storage guidance, security notes and required code changes.
- `.gitignore` — ignores local `js/firebase-config.js`.
- `README.md`, `admin/README.md` — updated product-experience, admin and backend-status documentation.

### Assets

- Eight `assets/images/*-detail-a.jpg` / `*-detail-b.jpg` gallery crops derived from the four existing product photos.
- Forty-eight responsive AVIF/WebP derivatives in `assets/images/optimized/` for those gallery crops.

## Verification performed

Source (`http://127.0.0.1:4173`) and production build (`http://127.0.0.1:4174`) were both checked with headless Chromium/Puppeteer after `npm run build`. Verification included:

- `node --check` on all changed classic scripts, CSS brace checks and a clean `npm run build` with five HTML outputs.
- Homepage: 4 featured cards, 4 stock badges, category links, search results with stock badges and product links, WhatsApp links and hero image.
- Shop: search by name/keyword, category, price range, mattress size, mattress type, low→high/high→low sorting, clear-all, URL state, combined filters and friendly no-match message.
- Product pages: gallery thumbnail switching, specs, size/variant selection, support links, stock-aware order request, related products and not-found state.
- Admin: add product with main + two gallery images and all new fields, cross-tab public update, quick stock change, featured toggle, edit-form prefill, public product page from a custom record, shop keyword search for that record and delete.
- Responsive checks at 320, 390, 768, 981 and 1440px across homepage, shop, product and admin pages; no horizontal overflow, console errors or failed HTTP requests.
- Desktop and mobile screenshots of shop, product and admin form were reviewed; form controls and stock CTA contrast were corrected after visual inspection.
- Product pages now include a stable loading skeleton and reserved content height; the dynamically rendered gallery/specifications and related section no longer shift the footer.
- Dist Lighthouse mobile performance after the product changes: homepage **100** (FCP 1.1s, LCP 1.4s, TBT 0ms, CLS 0, 206 KiB), shop **100** (FCP 1.1s, LCP 1.1s, TBT 0ms, CLS 0, 166 KiB), product **100** (FCP 1.0s, LCP 1.7s, TBT 0ms, CLS 0, 173 KiB).
- Dist and source both passed the same smoke and admin CRUD checks.
- Product-order buttons on homepage, shop and product pages remain exactly **Order**; out-of-stock and on-request items keep their descriptive `aria-label`s and stock-specific request messages.
- Contact/order integration checks on source and dist verified the phone link `tel:+254710565055`, `mailto:rafnainvestment@gmail.com`, Google Maps directions query, every WhatsApp URL targeting `wa.me/254710565055`, and responsive visible floating support buttons.
- Quick-order tests confirmed exactly two customer inputs, automatic product/quantity and selected size/variant inclusion, Shop Pickup without an address, Delivery with location shared later through WhatsApp, and draft text that does not claim confirmation. A simulated existing cart with multiple items retained each supplied product and quantity.
- Contact form tests verified customer details in the WhatsApp enquiry draft. Mobile contact and order-dialog layouts had no horizontal overflow; the full product/admin regression checks also passed on source and dist.

No React/TypeScript/Firebase connectivity/login/upload tests were run because those layers do not exist in this repository. No Firebase project was created, no connector write/deployment was made, and no credentials were added. The product experience and button-label changes were previously pushed to `arena/966ab413-joy`. The official contact and WhatsApp order-request integration is the current working-tree change and has not yet been committed or pushed.

## Firebase changes required and remaining configuration

1. Create a Firebase project and Web App; enable Auth, Firestore and Storage.
2. Copy `firebase/firebase-config.example.js` to `js/firebase-config.js` and fill in the Web App config.
3. Create an admin Auth user and set `{ admin: true }` as a custom claim from a trusted server/Cloud Function using the Admin SDK. Never put service-account credentials or claim-signing code in browser code.
4. Deploy the provided rules/indexes/hosting config:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage,hosting
   ```
5. Replace `admin/js/store.js` and `js/catalog.js` with the Firebase modular SDK adapters while keeping the normalized public shape. Public queries must include `where("published", "==", true)`, use `limit()`/`startAfter()` pagination, and avoid real-time listeners on public pages.
6. Add a Firebase Auth login screen and admin route guard. Replace browser-resized data URLs with Storage uploads and generated thumbnail/gallery variants.
7. Add network loading, empty and error states around Firestore queries and Storage uploads, then test Auth, rules, upload, published-product visibility and admin-only writes in the Emulator Suite before production.
8. The official public contact details are centralized in `js/business-config.js`. Replace only if the business later changes its verified details; replace sample product prices/photos with real business data before launch.

Supabase is connected to this Arena conversation but turned off. If Firebase is unavailable and a live Auth/database/storage backend is needed, turn Supabase on in Arena; no new connection is required.
