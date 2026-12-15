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
      name: "Mattresses",
      image: "assets/images/category-mattresses.jpg",
      alt: "White quilted mattress on a modern bed with a navy throw",
      href: "#featured"
    },
    {
      name: "Duvets & Bedding",
      image: "assets/images/category-bedding.jpg",
      alt: "Crisp white duvet and layered pillows on a made bed",
      href: "#categories"
    },
    {
      name: "Pillows & Cushions",
      image: "assets/images/category-pillows.jpg",
      alt: "Plump white pillows arranged against a navy headboard",
      href: "#categories"
    },
    {
      name: "Blankets & More",
      image: "assets/images/category-blankets.jpg",
      alt: "Folded ivory blankets on a bed with a navy throw",
      href: "#categories"
    }
  ],

  products: [
    {
      id: "orthopaedic-mattress",
      name: "Orthopaedic Mattress",
      category: "Mattresses",
      price: "KSh 28,500",
      image: "assets/images/product-orthopaedic-mattress.jpg",
      alt: "Thick white quilted orthopaedic mattress",
      message: "Hello RAFNA Investments, I would like to order the Orthopaedic Mattress."
    },
    {
      id: "spring-mattress",
      name: "Spring Mattress",
      category: "Mattresses",
      price: "KSh 22,900",
      image: "assets/images/product-spring-mattress.jpg",
      alt: "White quilted spring mattress with a plush top",
      message: "Hello RAFNA Investments, I would like to order the Spring Mattress."
    },
    {
      id: "premium-duvet",
      name: "Premium Duvet",
      category: "Duvets & Bedding",
      price: "KSh 6,800",
      image: "assets/images/product-premium-duvet.jpg",
      alt: "Folded premium white duvet and matching bedding",
      message: "Hello RAFNA Investments, I would like to order the Premium Duvet."
    },
    {
      id: "comfort-pillows",
      name: "Comfort Pillows",
      category: "Pillows & Cushions",
      price: "KSh 2,400",
      image: "assets/images/product-comfort-pillows.jpg",
      alt: "Pair of plump white comfort pillows",
      message: "Hello RAFNA Investments, I would like to order the Comfort Pillows."
    }
  ]
};
