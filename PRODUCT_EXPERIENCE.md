# RAFNA Investments — Public Storefront

This repository is the customer-facing RAFNA Investments website. The existing homepage, shop, product and contact pages retain the RAFNA logo, navy/champagne palette, typography, responsive layout, official contact details and WhatsApp ordering flow. The administrator application is maintained by a separate AI in a separate repository; this public build no longer includes its local dashboard prototype, login, product-management UI or footer link.

## Customer catalogue experience

- Homepage categories and featured product cards render from the public catalogue model.
- Shop search, category, price, size and product-type filters, relevance/price sorting, clear-all and URL state operate on loaded published products.
- Product URLs use the confirmed adapter's stable public identifier. The detail page shows the image gallery, description, KSh price, category, options, stock status and related products.
- Only records mapped as published are rendered. Missing, unpublished or deleted product identifiers resolve to a friendly unavailable/not-found state.
- Stock labels are `in-stock`, `out-of-stock` and `on-request`. Out-of-stock products use a WhatsApp restocking enquiry; on-request products use an availability enquiry.
- The WhatsApp request remains simple. It includes product, quantity, price, selected size/variant and product-page link when available, plus the existing required phone/order-method fields. The customer reviews and sends the draft; opening WhatsApp is not order confirmation.
- Contact details remain centralized in `js/business-config.js`; the separate customer-enquiry form is retained.

## Frontend architecture

- The site remains a multi-page Vite storefront with its existing static HTML/CSS shell. React/TypeScript islands drive catalogue, shop filters and product details so the design does not need to be rebuilt.
- Supabase client setup is in `src/supabase/client.ts`; it reads only the anon/publishable browser key and rejects known service-role/secret keys.
- Customer-facing view types are in `src/catalog/types.ts`.
- `src/catalog/schema-contract.ts` is the boundary for mapping the real admin/project schema. Its adapter is intentionally `null` until that schema is confirmed; no table or column names are guessed.
- `src/catalog/catalog-store.ts` enforces the published-only view model, handles bounded catalogue reads, uses a 45-second per-tab cache and revalidates on focus/visibility.
- Product images are resolved through the existing `product-images` Storage bucket once the admin application's object-path format and public-read policy are confirmed.

## Integration status and required next step

The Supabase connector is currently disabled in Arena, and this repository contains no project URL/public key. The local `supabase/schema.sql` is an unverified proposal from an earlier planning step, not a verified migration and not necessarily the admin application's deployed schema. **Do not run it against the shared project.** Until the admin schema and live project's RLS, relationships and Storage rules are verified, public catalogue queries remain intentionally disabled and the site displays a friendly setup/unavailable state rather than sample product records.

Before filling the adapter, verify with the admin repository/project: exact product/category table and column names; keys and category relationship; publication rule/RLS; field mappings for price, images, options, stock and category; route identifier; and Storage path/public-read behavior. Then implement only the confirmed public `SELECT` queries; the browser must never update product or stock data.

## Validation

Run `npm run typecheck` and `npm run build`. Browser checks should cover all public pages, published/unpublished product visibility, dynamic price/stock/price changes, image fallback, full query/filter behavior, stable product links, WhatsApp draft contents, 45-second cache revalidation and responsive layouts. Live database behavior cannot be verified until the schema and Supabase project are accessible.
