# Supabase schema for RAFNA Investments

`schema.sql` defines the PostgreSQL tables and row-level security (RLS) rules for the current product catalogue. It is compatible with Supabase Auth and uses the table names already referenced in `js/catalog-seed.js`.

## Apply it

1. Create a Supabase project.
2. Open **SQL Editor → New query**, paste the contents of [`schema.sql`](schema.sql), and run it.
3. Create the first administrator in **Authentication → Users**. Copy that user's UUID and run the commented `INSERT` at the end of `schema.sql`, replacing the example UUID. Only trusted project operators should add rows to `public.admin_users`.
4. Create a private or public-read `product-images` Storage bucket as appropriate, then configure Storage policies separately. This SQL does not create the bucket or its policies.
5. Never put the Supabase `service_role` key in browser code. The browser may use the project's public anon key only after the RLS rules and Auth flow are correctly in place.

## Tables and website fields

- `categories`: the category ID, name, description and image used by the shop/admin UI.
- `products`: name, category, KSh price, description, primary image, up to five extra gallery images, sizes, mattress types, variants, keywords, specifications, featured/published flags, availability status and creation timestamps.
- `admin_users`: a private allow-list of Supabase Auth user IDs permitted to change the catalogue.

The SQL uses snake_case column names. The frontend adapter should map them to the existing JavaScript shape, for example:

| Database | Website model |
| --- | --- |
| `category_id` | `categoryId` |
| `stock_status` | `stockStatus` |
| `image_url` | `image` |
| `gallery_image_urls` | additional entries after the primary URL in `images` |
| `added_at` | `addedAt` |
| `specs` | `specs` (`[{ label, value }]`) |

The site currently tracks the three availability labels `in-stock`, `out-of-stock` and `on-request`; it does not track counted units. The SQL deliberately follows that existing model instead of inventing stock quantities or a sales ledger.

## Important: schema is not a live connection

The current public pages and admin dashboard still use browser `localStorage`. Running this SQL does not connect the website to Supabase. Production use still requires a Supabase client/data adapter, admin sign-in and route protection, Storage upload code, and loading/error states. Public product queries must return published products; RLS enforces this even if a query is misconfigured.

The quick-order form and separate contact-enquiry form currently prepare WhatsApp drafts. They do not submit records to the database. No customer name, email, phone, address, order or enquiry is persisted by this schema, and opening WhatsApp does not confirm an order. Add server-side order/enquiry persistence only if the business explicitly wants that behavior and defines how consent and access should work.
