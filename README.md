# RAFNA Investments — Responsive Homepage UI

A high-fidelity, responsive homepage design for **RAFNA INVESTMENTS**, a mattress, bedding and household products business in Kamkunji, Nairobi. The single homepage adapts from a 1440px desktop layout to a 390px mobile layout while keeping the same brand identity and content.

## Run locally

```bash
npm run dev
# or
python3 -m http.server 4173 --bind 0.0.0.0
```

Open `http://localhost:4173` and resize the browser to view the desktop and mobile layouts.

The catalogue admin dashboard is available at `http://localhost:4173/admin/`. See [`admin/README.md`](admin/README.md) for its screens, demo data and Supabase integration notes.

A discreet **Admin** shield link in the public footer opens the dashboard, and the dashboard sidebar includes a **View website** link back to the homepage. These are navigation links only; protect `/admin/` with Supabase Auth in production.

## Brand assets

- `assets/brand/rafna-investments-logo.png` — official full RAFNA INVESTMENTS logo from the supplied upload.
- `assets/brand/rafna-r-mark.png` — official standalone navy/gold bed “R” mark from the supplied upload.
- Only empty white margins were trimmed from the supplied logo files; the artwork itself is unchanged.
- The brand colours are sampled from the logo: deep navy, white and champagne gold.

## Editable content

- Product names, sample prices, images, categories and WhatsApp messages live in [`js/content.js`](js/content.js).
- The WhatsApp business number is intentionally blank in `js/content.js`. Add it in international format, digits only, before launch (for example, `2547XXXXXXXX`). Until then, buttons open WhatsApp's share flow with a prefilled enquiry message.
- All displayed prices are **sample placeholders for the layout**, not verified RAFNA Investments prices.
- Replace the photorealistic demonstration photography in `assets/images/` with the business's own product photographs before publishing.

## Included interactions

- Desktop navigation dropdowns and mobile slide-down menu.
- Search dialog with product/category filtering and jump-to-result scrolling.
- WhatsApp ordering links with prefilled messages.
- Horizontally scrollable category cards and two-column product cards on mobile.
- Floating WhatsApp button on mobile.
- Reduced-motion and keyboard-focus support.

## Files

- `index.html` — complete semantic homepage.
- `styles.css` — desktop, tablet and mobile responsive design system.
- `js/content.js` — replaceable homepage data and WhatsApp configuration.
- `js/app.js` — card rendering, navigation, search and menu behaviour.
- `assets/fonts/` — self-hosted Manrope and Cormorant Garamond fonts with licenses.
