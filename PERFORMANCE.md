# Public storefront performance notes

The storefront keeps its current lightweight HTML/CSS structure and brand assets, with React islands for database-fed catalogue areas. Vite builds the public homepage, shop, product detail and contact pages. No administrator dashboard or product-management scripts are shipped from this repository.

## Current optimizations

- Existing responsive RAFNA logo, fonts and optimized local brand imagery are preserved.
- Product and category images are loaded lazily, with a shared fallback for missing or failed images.
- Product-page primary images load eagerly; gallery thumbnails and catalogue cards are lazy-loaded.
- Catalogue reads are bounded by the adapter contract (50-item pages, 200-item maximum), cached per tab for 45 seconds, and revalidated when the page regains focus/visibility.
- Vite serves the multi-page storefront and bundles React/TypeScript catalogue islands without rebuilding the site layout.
- The existing WhatsApp order and customer enquiry flows remain client-side and do not persist customer information.

## Build and verification

```bash
npm run typecheck
npm run build
npm run preview
```

The database adapter is intentionally unconfigured until the separate admin application's schema and the live Supabase project's public policies are verified. The connector is currently disabled, so no current live-query performance, image-storage or database measurements can be reported. Do not use the unverified `supabase/schema.sql` proposal against the shared project.

After schema approval, validate query limits/pagination, short-cache refresh behavior, public-only published-product access, image fallback and layouts at mobile/tablet/desktop widths before deployment. Do not claim Lighthouse scores or live database behavior without measuring the built storefront against the configured shared project.
