import { useEffect, useSyncExternalStore } from "react";
import {
  getCatalogSnapshot,
  loadPublicCatalog,
  subscribeCatalog,
  type CatalogSnapshot
} from "./catalog-store";

export function useCatalog(): CatalogSnapshot {
  const snapshot = useSyncExternalStore(subscribeCatalog, getCatalogSnapshot, getCatalogSnapshot);
  useEffect(() => {
    void loadPublicCatalog();
  }, []);
  return snapshot;
}
