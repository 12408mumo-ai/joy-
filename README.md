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

## Schema coordination — required before database queries are enabled

This repository does not contain the separate admin application's confirmed schema, and its older `supabase/schema.sql` file is an **unverified proposal**, not evidence of the live project's tables. The Supabase connector is currently disabled in Arena, so the deployed project and relationships could not be inspected. The public integration therefore has a typed schema-adapter boundary in `src/catalog/schema-contract.ts`, deliberately left unconfigured rather than querying guessed tables or columns. Until the admin schema is confirmed, the customer catalogue shows a friendly connection/setup message instead of sample product data.

Before implementing that adapter, obtain and verify from the admin application/project:

- exact product and category table names, columns, types and foreign-key relationship;
- the stable public product identifier (slug or ID) and how deleted/unpublished products are excluded;
- the published-product predicate and public `SELECT` RLS policies;
- exact price, description, image/gallery, sizes/variants, stock-status and category fields;
- whether image values are full URLs or Storage object paths and the public-read policy for `product-images`;
- the agreed stock-status values (`in-stock`, `out-of-stock`, `on-request`) and any category-visibility rules.

Do not execute the unverified proposal SQL against the shared project. Do not create replacement tables or a new Supabase project. Once the actual contract is confirmed, implement the adapter in `src/catalog/schema-contract.ts`; it must query only published products, map confirmed fields to `src/catalog/types.ts`, and use the existing `product-images` bucket.

The catalog store is designed for a bounded result (page size 50, maximum 200) and a short 45-second per-tab cache with focus/visibility revalidation. If the catalog outgrows that limit, extend the confirmed adapter with pagination or server-side filters. A realtime subscription can be added after the actual table and publication contract are known. Product details and orders remain customer-facing only; order requests continue to open a prefilled WhatsApp draft for the customer to review and send.
