export type StockStatus = "in-stock" | "out-of-stock" | "on-request";

export interface ProductSpec {
  label: string;
  value: string;
}

export interface CatalogCategory {
  /** Stable public identifier supplied by the confirmed database adapter. */
  id: string;
  slug?: string;
  name: string;
  description: string;
  imageUrl: string;
  published?: boolean;
  featured?: boolean;
  featuredOrder?: number | null;
  displayOrder?: number | null;
}

export interface CatalogProduct {
  /** Stable public route identifier supplied by the confirmed database adapter. */
  id: string;
  slug?: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number | null;
  stockQuantity?: number | null;
  featuredOrder?: number | null;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  images: string[];
  sizes: string[];
  types: string[];
  variants: string[];
  keywords: string[];
  specs: ProductSpec[];
  stockStatus: StockStatus;
  featured: boolean;
  /** The adapter must map the real publication field; public views filter false. */
  published: boolean;
}

export interface PublicCatalog {
  categories: CatalogCategory[];
  products: CatalogProduct[];
}

export interface CatalogViewModel extends CatalogProduct {
  category: string;
  priceLabel: string;
  image: string;
  alt: string;
  href: string;
}
