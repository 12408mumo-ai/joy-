# RAFNA Investments — Admin Dashboard UI

A premium, minimal admin interface for managing the public RAFNA INVESTMENTS product catalogue. It includes desktop and mobile layouts for the dashboard overview, products management, add/edit product form and categories management.

## Run locally

From the repository root:

```bash
npm run dev
# or
python3 -m http.server 4173 --bind 0.0.0.0
```

Then open:

```text
http://localhost:4173/admin/
```

For the optimized production build, run `npm install && npm run build && npm run preview` from the repository root and open `http://localhost:4174/admin/`. The build uses relative hashed asset URLs and can also be hosted from a subdirectory. See [`../PERFORMANCE.md`](../PERFORMANCE.md) for the production-build audit and results.

Resize the browser to switch between the desktop layout and the dedicated 390px mobile layout.

The public homepage has a discreet **Admin** shield link in its footer that opens this dashboard. Use **View website** in the dashboard sidebar or account menu to return to the homepage. These links are navigation only; the prototype has **no authentication**. Protect `/admin/` with Firebase Auth and an `admin` custom claim in production.

## Screens

The dashboard is a single-page, hash-routed UI:

| Route | Screen |
| --- | --- |
| `#dashboard` | Overview, summary cards and recently added products |
| `#products` | Search, category filter, product table/cards and pagination |
| `#add-product` | Add New Product form with drag-and-drop image upload |
| `#edit-product/:id` | Same form prefilled with existing product information |
| `#categories` | Product Categories cards with custom photos, add, edit and delete |

## What is functional in this prototype

- Add, edit and delete products.
- Search products and filter by category.
- Pagination with three products per page.
- Add, edit and delete custom categories, each with its own uploaded photo, with protection against deleting a category that is still in use.
- New products and custom categories with their photos are reflected on the homepage, shop and product pages through `../js/catalog.js`.
- Set prices, stock status, published/featured flags, sizes, mattress types, variants, search keywords and specifications.
- Quick stock-status updates and featured toggles directly in the products table/cards.
- Image drag-and-drop, browse, preview, replace and remove for the main product image, category image and up to five extra gallery images.
- A preparing-image loading state, duplicate-upload guard and fallback image for failed image loads.
- Uploaded images are resized in the browser to keep the local demo store lightweight.
- Inline validation messages, loading states, success/error toasts and delete confirmation dialogs.
- Mobile navigation drawer, product cards, touch-friendly actions and large form fields.

Demo changes are saved in `localStorage` under `rafna-admin-catalog-v1`. They are preview data only and do not represent real business records or financial statistics. All public pages read that same key in this prototype; keep the admin and public pages on the same origin when previewing.

## Colour cycle

An inline theme bootstrap in both HTML files gives the public site and admin dashboard the same synchronized theme phase. The original navy + champagne-gold palette and a Forest Green + Champagne + Ivory palette alternate every 10 seconds. The official RAFNA logo remains unchanged in both themes, and reduced-motion preferences remove the colour transition while keeping the requested theme cycle.

## Backend status and Firebase requirements

The runtime is a browser-only local demo. It has no Firebase Auth screen, Firestore/Storage SDK or authenticated route guard; the `DEMO MODE` badge and sidebar now say “Local demo session / Browser storage only” rather than implying a secure session.

To make this dashboard production-ready:

- **Auth:** add a Firebase Auth login screen and route guard; require `request.auth.token.admin == true` for writes.
- **Database:** replace [`js/store.js`](js/store.js) with Firestore reads/writes for the `products` and `categories` collections described in [`../firebase/README.md`](../firebase/README.md).
- **Storage:** replace browser-resized data URLs with Firebase Storage uploads and generated thumbnails/gallery variants.
- **Public site:** replace the localStorage adapter in [`../js/catalog.js`](../js/catalog.js) with constrained Firestore queries.
- **Rules/indexes:** deploy [`../firebase/firestore.rules`](../firebase/firestore.rules), [`../firebase/storage.rules`](../firebase/storage.rules) and [`../firebase/firestore.indexes.json`](../firebase/firestore.indexes.json).

The Firebase configuration artifacts are setup requirements, not an active connection. See [`../PRODUCT_EXPERIENCE.md`](../PRODUCT_EXPERIENCE.md) for the implementation and verification summary.

There is no persistent cart, backend checkout or payment processing, sales accounting, payroll, invoices, financial reporting, warehouse inventory or customer order database. The public site offers a minimal in-browser quick-order form that asks for a phone number and pickup/delivery method, then prepares a WhatsApp draft with the selected product and any available quantity. The request is not stored or confirmed until RAFNA Investments responds.

## Brand assets

- The official full RAFNA INVESTMENTS logo is used in the sidebar and mobile header.
- The official bed “R” mark is used as the browser favicon.
- Brand assets, fonts and product photography are reused from the repository root; the logo artwork is unchanged.
