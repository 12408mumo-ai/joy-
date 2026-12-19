import type { SupabaseClient } from "@supabase/supabase-js";
import type { CatalogCategory, CatalogProduct } from "./types";

export interface RawCatalogPage {
  categories: unknown[];
  products: unknown[];
}

export interface PublicCatalogSchemaAdapter {
  fetchPublishedCatalog(
    client: SupabaseClient,
    options: { pageSize: number; maxItems: number }
  ): Promise<RawCatalogPage>;
  fetchPublishedProduct(client: SupabaseClient, publicIdentifier: string): Promise<unknown | null>;
  mapCategory(row: unknown, client: SupabaseClient): CatalogCategory;
  mapProduct(row: unknown, categories: readonly CatalogCategory[], client: SupabaseClient): CatalogProduct;
}

// The confirmed RAFNA schema is integrated through a read-only public adapter.
// The separate SQL proposal in supabase/schema.sql remains unverified and is
// not used by this adapter.
export { publicCatalogSchemaAdapter } from "./rafna-schema-adapter";
