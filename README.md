# RAFNA Investments — Public Storefront

The customer-facing RAFNA Investments website for mattresses, bedding and household products. It retains the existing RAFNA logo, navy/champagne visual identity, typography, layout, responsive design, contact links and WhatsApp ordering flow. The separate administration application is maintained in its own repository and is not part of this build.

## Local development

```bash
npm install
cp .env.example .env.local
# Add the existing Supabase project's public URL and anon/publishable key when available.
npm run dev
```

Vite serves the storefront at `http://localhost:4173`. Run `npm run typecheck` and `npm run build` before deployment; `npm run preview` serves the production build on port 4174.

## Customer pages

- `index.html` — branded homepage, database-fed category rail, featured products and catalogue-backed search.
- `shop.html` — database-fed search, category, price, size and type filters, sorting and clear-all controls.
- `product.html?id=...` — dynamic product details, image gallery, selected options, stock-aware WhatsApp request and related products.
- `contact.html` — the existing customer contact channels and separate WhatsApp enquiry form.

The public build contains no administrator login, dashboard, product CRUD or upload UI. Do not add those features here; they belong to the separate admin application.

## Supabase environment

The browser client reads only:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

The second variable may contain the project's anon key or newer publishable key. The client rejects known service-role/secret keys. Never put a service-role key in a `VITE_*` variable, source file, Git, or browser build. Set real values in local `.env.local` or the public site's deployment environment; `.env.local` is ignored by Git.

## Public catalogue integration

The public read-only adapter in `src/catalog/rafna-schema-adapter.ts` uses the supplied RAFNA schema contract. It selects only these existing columns:

- Categories: `id`, `name`, `slug`, `description`, `image_path`, `is_visible`, `is_featured`, `featured_order`, `display_order`.
- Products: `id`, `title`, `slug`, `category_id`, `price`, `original_price`, `main_image_path`, `stock_quantity`, `stock_status`, `status`, `is_featured`, `featured_order`.

It filters categories to `is_visible = true` and products to `status = 'published'`. It does not filter by stock quantity, so zero-stock products remain visible and retain the existing `in-stock`, `out-of-stock` and `on-request` behavior. Image paths are resolved through the existing public `product-images` Storage bucket. The adapter does not query unconfirmed description, gallery or option fields, and the browser uses only the anon/publishable key.

The separate `supabase/schema.sql` file remains an **unverified proposal**. Do not execute it against the shared project, create replacement tables, or change security policies to work around frontend issues. Production Vercel environment values, live anonymous RLS access, Storage URL access and deployed-page behavior must still be verified against the existing project.

The catalog store is designed for a bounded result (page size 50, maximum 200) and a short 45-second per-tab cache with focus/visibility revalidation. If the catalogue outgrows that limit, extend the adapter with pagination or server-side filters. Product details and orders remain customer-facing only; order requests continue to open a prefilled WhatsApp draft for the customer to review and send.
