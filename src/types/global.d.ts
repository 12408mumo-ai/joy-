import type { CatalogCategory, CatalogProduct } from "../catalog/types";

interface RafnaOrderCta {
  kind: "order" | "restock" | "request";
  label: string;
  ariaLabel: string;
  message: string;
  pageUrl: string;
}

interface RafnaSiteApi {
  fallbackImage: string;
  qs(selector: string, scope?: ParentNode): Element | null;
  qsa(selector: string, scope?: ParentNode): HTMLElement[];
  escapeHtml(value: unknown): string;
  icon(name: string, className?: string): string;
  thumbnailImage(image: string): string;
  stockBadge(product: CatalogProduct | string): string;
  productCta(product: CatalogProduct, options?: { size?: string; variant?: string }): RafnaOrderCta;
  whatsappUrl(message: string): string;
  hydrateBusinessInfo(scope?: ParentNode): void;
  hydrateWhatsAppLinks(scope?: ParentNode): void;
  closeMenu(restoreFocus?: boolean): void;
}

declare global {
  interface Window {
    RAFNA_SITE?: RafnaSiteApi;
    RAFNA_CATALOG_DATA?: {
      categories: Array<CatalogCategory & { image: string; href: string }>;
      products: Array<CatalogProduct & {
        category: string;
        priceLabel: string;
        image: string;
        alt: string;
        href: string;
      }>;
    };
  }

  interface ImportMetaEnv {
    readonly VITE_SUPABASE_URL?: string;
    readonly VITE_SUPABASE_ANON_KEY?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}

export {};
