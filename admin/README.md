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

Resize the browser to switch between the desktop layout and the dedicated 390px mobile layout.

The public homepage has a discreet **Admin** shield link in its footer that opens this dashboard. Use **View website** in the dashboard sidebar, or **View public site** in the account menu, to return to the homepage. These links are navigation only; Supabase Auth should protect `/admin/` in production.

## Screens

The dashboard is a single-page, hash-routed UI:

| Route | Screen |
| --- | --- |
| `#dashboard` | Overview, summary cards and recently added products |
| `#products` | Search, category filter, product table/cards and pagination |
| `#add-product` | Add New Product form with drag-and-drop image upload |
| `#edit-product/:id` | Same form prefilled with existing product information |
| `#categories` | Product Categories cards with add, edit and delete |

## What is functional in this prototype

- Add, edit and delete products.
- Search products and filter by category.
- Pagination with three products per page.
- Add, edit and delete categories, with protection against deleting a category that is still in use.
- Image drag-and-drop, browse, preview, replace and remove.
- Uploaded images are resized in the browser to keep the local demo store lightweight.
- Inline validation messages, loading states, success/error toasts and delete confirmation dialogs.
- Mobile navigation drawer, product cards, touch-friendly actions and large form fields.

Demo changes are saved in `localStorage` under `rafna-admin-catalog-v1`. They are preview data only and do not represent real business records or financial statistics.

## Supabase-ready architecture

The Supabase connector is currently off in this conversation, so no live authentication, database or storage wiring was attempted. Turn Supabase on in Arena if you want the production integration connected.

The UI is structured so [`js/store.js`](js/store.js) can be replaced with Supabase calls:

- **Auth:** guard `/admin/` with a Supabase Auth session check and redirect unauthenticated visitors to a login page.
- **Database:** use `products` and `categories` tables matching the field shape in [`js/content.js`](js/content.js).
- **Storage:** upload product images to the `product-images` bucket and save the returned public URL.
- **Public site:** replace the static homepage data in `../js/content.js` with a Supabase query so saved catalogue changes appear on the public website.
- **Configuration:** `window.RAFNA_ADMIN_CONFIG.supabase` in `js/content.js` records the intended URL, anon key, bucket and table names.

No shopping cart, checkout, payments, sales accounting, payroll, invoices, financial reports, warehouse inventory or customer order database features are included. Customers continue to order directly through WhatsApp from the public website.

## Brand assets

- The official full RAFNA INVESTMENTS logo is used in the sidebar and mobile header.
- The official bed “R” mark is used as the browser favicon.
- Brand assets, fonts and product photography are reused from the repository root; the logo artwork is unchanged.
