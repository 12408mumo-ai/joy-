# Supabase notes for the public storefront

## Important: the SQL file is not the verified project schema

[`schema.sql`](schema.sql) is an **unverified draft proposal** from an earlier website-planning step. It was not inspected against the live Supabase project and was not confirmed with the separate admin application. **Do not run it against the shared production project.** Doing so could add competing tables or policies. No database changes have been made from this repository.

The Supabase connector is currently turned off in Arena, and this checkout has no project URL/key configuration. Therefore the actual project tables, relationships, RLS and Storage policies have not been verified. No new project should be created.

## Current public-site integration boundary

- `src/supabase/client.ts` reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` only. It supports the anon or publishable key and rejects known service-role/secret keys.
- `src/catalog/types.ts` defines the customer-facing product/category view model; it is not a claim about physical database column names.
- `src/catalog/schema-contract.ts` defines the adapter interface and intentionally exports a `null` adapter until the admin application's deployed schema is confirmed. This prevents guessed `.from(...)` calls.
- `src/catalog/catalog-store.ts` provides published-data validation, short session caching and graceful error states. Its query methods will run only through the confirmed adapter.
- Product images should resolve through the existing `product-images` Storage bucket after its object path format and public-read policy are verified.

Until the contract is confirmed, the storefront does not show hardcoded sample products; catalogue areas display a friendly setup/unavailable state. This is a deliberate integration hold, not a working live Supabase connection.

## Required from the admin application / existing project

Before implementing a query adapter, inspect the admin repository and live project and confirm:

1. Exact product and category table names, field names/types, primary keys and category foreign-key relationship.
2. Which field is the stable product URL identifier (slug or ID).
3. How publication is represented and the exact public `SELECT` RLS policy that excludes drafts and deleted products.
4. Mappings for name, descriptions, KSh price, images/gallery, category labels, sizes, variants, types, keywords/specifications, featured state and stock status.
5. Whether image values are absolute public URLs or Storage object paths; verify read access to the `product-images` bucket without exposing a secret key.
6. The agreed stock enum and whether categories have their own public/visible flag.

Set the site's public URL and anon/publishable key in local `.env.local` or deployment environment variables. Never share them in chat; never use or expose `service_role` / `sb_secret_` keys in browser code.
