# RAFNA Investments — Public Storefront

This repository is the customer-facing RAFNA Investments website. The existing homepage, shop, product and contact pages retain the RAFNA logo, navy/champagne palette, typography, responsive layout, official contact details and WhatsApp ordering flow. The administrator application is maintained by a separate AI in a separate repository; this public build no longer includes its local dashboard prototype, login, product-management UI or footer link.

## Customer catalogue experience

- Homepage categories and featured product cards render from the public catalogue model.
- Shop search, category, price, size and product-type filters, relevance/price sorting, clear-all and URL state operate on loaded published products.
- Product URLs use the product ID, with published slug lookup supported for incoming public links. The confirmed schema supplies a main image, KSh price, category and stock status; it does not include gallery, description or option columns.
- Only records mapped as published are rendered. Missing, unpublished or deleted product identifiers resolve to a friendly unavailable/not-found state.
- Stock labels are `in-stock`, `out-of-stock` and `on-request`. Out-of-stock products use a WhatsApp restocking enquiry; on-request products use an availability enquiry.
- The WhatsApp request remains simple. It includes product, quantity, price, selected size/variant and product-page link when available, plus the existing required phone/order-method fields. The customer reviews and sends the draft; opening WhatsApp is not order confirmation.
- Contact details remain centralized in `js/business-config.js`; the separate customer-enquiry form is retained.

## Frontend architecture

- The site remains a multi-page Vite storefront with its existing static HTML/CSS shell. React/TypeScript islands drive catalogue, shop filters and product details so the design does not need to be rebuilt.
- Customer-facing view types are in `src/catalog/types.ts`.
- `src/catalog/schema-contract.ts` defines the adapter boundary; `src/catalog/rafna-schema-adapter.ts` implements the supplied existing product/category columns without guessing extra fields.
- The adapter reads only visible categories and published products, maps the three existing stock statuses, keeps zero-stock products in the result, and resolves `main_image_path` through the `product-images` bucket.
- `src/catalog/catalog-store.ts` enforces the published-only view model, handles bounded catalogue reads, uses a 45-second per-tab cache and revalidates on focus/visibility. Read failures are shown in the public UI with their request detail and a retry action.
- Supabase client setup is in `src/supabase/client.ts`; it reads only the anon/publishable browser key and rejects known service-role/secret keys. The browser adapter issues public reads only.

## Integration status

The frontend adapter now matches the schema supplied for this incident. The local `supabase/schema.sql` remains an unverified proposal from an earlier planning step, not a verified migration. **Do not run it against the shared project.** Production Vercel environment values, live anonymous RLS access, Storage image access, deployed homepage/Shop behavior and the requested product lookup still require live verification. Do not create tables/projects or change database security policies to work around a frontend issue.

The confirmed public fields do not include product descriptions, galleries or size/variant options, so the adapter does not query or invent them. If those are added to the real contract later, coordinate that change against the existing admin/project schema first.

## Validation

Run `npm run typecheck` and `npm run build`. Browser checks should cover all public pages, published/unpublished product visibility, price and stock-state mapping, image URLs/fallback, query/filter behavior, product links, WhatsApp draft contents, 45-second cache revalidation and responsive layouts. Live RLS, Storage, environment and deployed-page behavior cannot be verified until the existing Supabase/Vercel projects are accessible.
