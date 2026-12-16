/*
 * Official Rafna Investments business contact details.
 * Keep the public phone, WhatsApp, email, location and directions link here so
 * every page and every customer-message flow uses the same source of truth.
 */
(function () {
  "use strict";

  const phoneDigits = "254710565055";
  const location = "Kamkunji, Gikomba, Nairobi, Kenya";

  window.RAFNA_BUSINESS = Object.freeze({
    name: "Rafna Investments",
    phone: Object.freeze({
      digits: phoneDigits,
      international: `+${phoneDigits}`,
      display: "+254 710 565055",
      href: `tel:+${phoneDigits}`
    }),
    whatsapp: Object.freeze({
      digits: phoneDigits,
      url: `https://wa.me/${phoneDigits}`
    }),
    email: "rafnainvestment@gmail.com",
    location,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`
  });
})();
