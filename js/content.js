/*
 * Fallback homepage content.
 * js/catalog.js replaces the catalogue arrays below with admin-managed records
 * when a local demo catalogue is available. Product names, images and prices
 * are visual placeholders for this design.
 * Add the business WhatsApp number in international format (digits only) when available.
 */
window.RAFNA_CONTENT = {
  whatsapp: {
    number: "",
    defaultMessage: "Hello RAFNA Investments, I would like to enquire about your products."
  },

  categories: [
    {
      id: "mattresses",
      name: "Mattresses",
      image: "assets/images/category-mattresses.jpg",
      alt: "White quilted mattress on a modern bed with a navy throw",
      href: "shop.html?category=mattresses"
    },
    {
      id: "beddings",
      name: "Beddings",
      image: "assets/images/category-bedding.jpg",
      alt: "Crisp white duvet and layered pillows on a made bed",
      href: "shop.html?category=beddings"
    },
    {
      id: "household-products",
      name: "Household Products",
      image: "assets/images/category-pillows.jpg",
      alt: "Plump white pillows arranged against a navy headboard",
      href: "shop.html?category=household-products"
    },
    {
      id: "orthopaedic-mattresses",
      name: "Orthopaedic Mattresses",
      image: "assets/images/product-orthopaedic-mattress.jpg",
      alt: "Firm white orthopaedic mattress detail",
      href: "shop.html?category=orthopaedic-mattresses"
    }
  ],

  products: [
    {
      id: "orthopaedic-mattress",
      name: "Orthopaedic Mattress",
      category: "Orthopaedic Mattresses",
      categoryId: "orthopaedic-mattresses",
      price: 28500,
      priceLabel: "KSh 28,500",
      image: "assets/images/product-orthopaedic-mattress.jpg",
      images: [
        "assets/images/product-orthopaedic-mattress.jpg",
        "assets/images/product-orthopaedic-mattress-detail-a.jpg",
        "assets/images/product-orthopaedic-mattress-detail-b.jpg"
      ],
      alt: "Thick white quilted orthopaedic mattress",
      description: "Firm, supportive quilted mattress designed for balanced spinal alignment and lasting everyday comfort.",
      sizes: ["3ft", "4ft", "4ft6", "5ft", "6ft"],
      types: ["Orthopaedic"],
      variants: ["Firm", "Extra Firm"],
      specs: [
        { label: "Comfort", value: "Firm orthopaedic support" },
        { label: "Core", value: "High-density reflex foam" },
        { label: "Warranty", value: "5 years" }
      ],
      keywords: ["orthopaedic", "firm", "back support", "foam", "mattress"],
      stockStatus: "in-stock",
      featured: true,
      published: true,
      href: "product.html?id=orthopaedic-mattress"
    },
    {
      id: "spring-mattress",
      name: "Spring Mattress",
      category: "Mattresses",
      categoryId: "mattresses",
      price: 22900,
      priceLabel: "KSh 22,900",
      image: "assets/images/product-spring-mattress.jpg",
      images: [
        "assets/images/product-spring-mattress.jpg",
        "assets/images/product-spring-mattress-detail-a.jpg",
        "assets/images/product-spring-mattress-detail-b.jpg"
      ],
      alt: "White quilted spring mattress with a plush top",
      description: "Plush quilted spring mattress with a supportive core and a soft, breathable sleeping surface.",
      sizes: ["3ft", "4ft", "4ft6", "5ft", "6ft"],
      types: ["Spring"],
      variants: ["Medium", "Plush"],
      specs: [
        { label: "Comfort", value: "Medium-plush" },
        { label: "Core", value: "Bonnell spring unit" },
        { label: "Warranty", value: "3 years" }
      ],
      keywords: ["spring", "plush", "medium", "mattress", "bed"],
      stockStatus: "in-stock",
      featured: true,
      published: true,
      href: "product.html?id=spring-mattress"
    },
    {
      id: "premium-duvet",
      name: "Premium Duvet",
      category: "Beddings",
      categoryId: "beddings",
      price: 6800,
      priceLabel: "KSh 6,800",
      image: "assets/images/product-premium-duvet.jpg",
      images: [
        "assets/images/product-premium-duvet.jpg",
        "assets/images/product-premium-duvet-detail-a.jpg",
        "assets/images/product-premium-duvet-detail-b.jpg"
      ],
      alt: "Folded premium white duvet and matching bedding",
      description: "Soft, lofty duvet with matching pillowcases for a clean and comfortable bedroom finish.",
      sizes: ["Single", "Double", "Queen", "King"],
      types: [],
      variants: ["4.5 Tog", "10.5 Tog", "13.5 Tog"],
      specs: [
        { label: "Filling", value: "Hypoallergenic microfibre" },
        { label: "Includes", value: "Matching pillowcases" }
      ],
      keywords: ["duvet", "bedding", "blanket", "pillowcase", "soft"],
      stockStatus: "on-request",
      featured: false,
      published: true,
      href: "product.html?id=premium-duvet"
    },
    {
      id: "comfort-pillows",
      name: "Comfort Pillows",
      category: "Household Products",
      categoryId: "household-products",
      price: 2400,
      priceLabel: "KSh 2,400",
      image: "assets/images/product-comfort-pillows.jpg",
      images: [
        "assets/images/product-comfort-pillows.jpg",
        "assets/images/product-comfort-pillows-detail-a.jpg",
        "assets/images/product-comfort-pillows-detail-b.jpg"
      ],
      alt: "Pair of plump white comfort pillows",
      description: "A pair of plump, breathable pillows with crisp piped cotton covers for everyday comfort.",
      sizes: ["Standard", "King"],
      types: [],
      variants: ["Pair", "Single"],
      specs: [
        { label: "Filling", value: "Breathable hollowfibre" },
        { label: "Support", value: "Medium" }
      ],
      keywords: ["pillow", "pillows", "cushion", "bedding", "pair"],
      stockStatus: "out-of-stock",
      featured: false,
      published: true,
      href: "product.html?id=comfort-pillows"
    }
  ]
};
