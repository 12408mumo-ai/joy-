/*
 * Shared catalogue configuration and demo seed.
 *
 * Both the public homepage and admin dashboard load this file so the public
 * site does not need to download an admin-only script. This is a local,
 * Supabase-ready design prototype; replace the local store with Supabase
 * queries and Storage uploads for production.
 */
window.RAFNA_ADMIN_CONFIG = {
  mode: "local-demo",
  storageKey: "rafna-admin-catalog-v1",
  pageSize: 3,
  maxImageSizeMB: 5,
  productImageMaxEdge: 1200,
  categoryImageMaxEdge: 1000,
  allowedImageTypes: ["image/jpeg", "image/png", "image/webp"],
  supabase: {
    url: "",
    anonKey: "",
    storageBucket: "product-images",
    tables: {
      products: "products",
      categories: "categories"
    }
  }
};

window.RAFNA_ADMIN_SEED = {
  categories: [
    {
      id: "mattresses",
      name: "Mattresses",
      description: "Everyday spring, foam and hybrid mattresses.",
      image: "../assets/images/category-mattresses.jpg"
    },
    {
      id: "orthopaedic-mattresses",
      name: "Orthopaedic Mattresses",
      description: "Firmer support-focused mattresses.",
      image: "../assets/images/product-orthopaedic-mattress.jpg"
    },
    {
      id: "beddings",
      name: "Beddings",
      description: "Duvets, sheets and coordinated bedding sets.",
      image: "../assets/images/category-bedding.jpg"
    },
    {
      id: "household-products",
      name: "Household Products",
      description: "Pillows, blankets and other home comfort essentials.",
      image: "../assets/images/category-pillows.jpg"
    }
  ],

  products: [
    {
      id: "orthopaedic-mattress",
      name: "Orthopaedic Mattress",
      categoryId: "orthopaedic-mattresses",
      price: 28500,
      description: "Firm, supportive quilted mattress designed for balanced spinal alignment and lasting everyday comfort.",
      image: "../assets/images/product-orthopaedic-mattress.jpg",
      addedAt: "2026-12-15T09:30:00.000Z",
      dateLabel: "Today",
      isRecent: true
    },
    {
      id: "spring-mattress",
      name: "Spring Mattress",
      categoryId: "mattresses",
      price: 22900,
      description: "Plush quilted spring mattress with a supportive core and a soft, breathable sleeping surface.",
      image: "../assets/images/product-spring-mattress.jpg",
      addedAt: "2026-12-14T11:00:00.000Z",
      dateLabel: "Yesterday",
      isRecent: true
    },
    {
      id: "premium-duvet",
      name: "Premium Duvet",
      categoryId: "beddings",
      price: 6800,
      description: "Soft, lofty duvet with matching pillowcases for a clean and comfortable bedroom finish.",
      image: "../assets/images/product-premium-duvet.jpg",
      addedAt: "2026-12-12T14:15:00.000Z",
      dateLabel: "12 Dec 2026",
      isRecent: false
    },
    {
      id: "comfort-pillows",
      name: "Comfort Pillows",
      categoryId: "household-products",
      price: 2400,
      description: "A pair of plump, breathable pillows with crisp piped cotton covers for everyday comfort.",
      image: "../assets/images/product-comfort-pillows.jpg",
      addedAt: "2026-12-08T10:45:00.000Z",
      dateLabel: "08 Dec 2026",
      isRecent: false
    }
  ]
};
