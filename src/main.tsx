import React from "react";
import { createRoot } from "react-dom/client";
import {
  CategoryRail,
  FeaturedProducts,
  ProductDetailPage,
  ShopCategoryBanner,
  RelatedProducts,
  ShopCatalogResults
} from "./components/CatalogApp";
import { loadPublicCatalog, startCatalogRevalidation } from "./catalog/catalog-store";

const mounts: Array<[string, React.ComponentType]> = [
  ["category-rail", CategoryRail],
  ["product-grid", FeaturedProducts],
  ["shop-results", ShopCatalogResults],
  ["category-banner-content", ShopCategoryBanner],
  ["product-detail", ProductDetailPage],
  ["related-products", RelatedProducts]
];

for (const [id, Component] of mounts) {
  const element = document.getElementById(id);
  if (element) createRoot(element).render(<Component />);
}

startCatalogRevalidation();
void loadPublicCatalog();
