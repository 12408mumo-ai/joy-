# Firebase integration requirements

These files are **deployment-ready configuration**, not an active Firebase connection. The current repository is a static HTML/CSS/vanilla-JS site with a `localStorage` catalogue. It has no React/TypeScript source, Firebase SDK dependency, Firebase Auth screen, Firestore query layer or Cloud Storage upload code. The product-experience features were implemented in that existing architecture; this document lists exactly what must change to move them onto Firebase.

Do **not** put Firebase Admin SDK credentials, service-account JSON or custom-claim signing code in the browser. Admin privileges must be granted from a trusted server/Cloud Function.

## 1. Files included

| File | Purpose |
| --- | --- |
| `firebase.json` | Firebase Hosting, Firestore and Storage deployment config; includes cache headers. |
| `firebase/firestore.rules` | Public read for published products/categories; admin-only writes via `admin == true` custom claim. |
| `firebase/storage.rules` | Public image reads; authenticated-admin image writes under `product-images/`. |
| `firebase/firestore.indexes.json` | Composite indexes for category, price, featured and published queries. |
| `firebase/firebase-config.example.js` | Placeholder Firebase **web** config. Copy to `js/firebase-config.js` and fill from Firebase Console. |

## 2. Required Firebase project setup

1. Create a Firebase project and register a Web App.
2. Enable **Authentication** (Email/Password or another provider) for administrators.
3. Enable **Cloud Firestore** and **Firebase Storage**.
4. Copy `firebase/firebase-config.example.js` to `js/firebase-config.js` and replace the placeholders with the Web App config.
5. Create the first admin user in Firebase Authentication.
6. From a trusted Node/Cloud Functions environment, set the custom claim:
   ```js
   await admin.auth().setCustomUserClaims(uid, { admin: true });
   ```
   The user must sign out and back in (or refresh their token) before the claim is available client-side.
7. Deploy rules/indexes/hosting:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage,hosting
   ```

## 3. Firestore data shape

Use one `products` collection and one `categories` collection. The normalized local model in `js/catalog-seed.js` maps to this shape:

```text
products/{productId}
  name: string
  categoryId: string
  price: number
  description: string
  image: string                    // primary Storage download URL
  images: string[]                 // gallery Storage download URLs
  sizes: string[]
  types: string[]                  // foam, fibre, spring, orthopaedic
  variants: string[]
  keywords: string[]
  specs: [{ label: string, value: string }]
  stockStatus: "in-stock" | "out-of-stock" | "on-request"
  featured: boolean
  published: boolean
  addedAt: timestamp

categories/{categoryId}
  name: string
  description: string
  image: string
```

The Firestore rules only expose `published == true` products to public visitors. Admin clients may read unpublished products.

## 4. Query guidance

- Public product lists must include `where("published", "==", true)` so the security rule can evaluate the query.
- Homepage featured products: `where("published", "==", true)`, `where("featured", "==", true)`, `orderBy("addedAt", "desc")`, `limit(4)`.
- Shop category filter: add `where("categoryId", "==", selectedCategory)` and the published constraint.
- Price sorting: add `orderBy("price", "asc" | "desc")`.
- Pagination: use `limit(pageSize)` and `startAfter(lastVisible)`; do not download the full collection.
- Prefer one-time `getDocs()` reads on public pages. Use real-time listeners only inside the authenticated admin dashboard where live updates are genuinely needed.
- Cache category records and reuse product results when navigating back from a product detail page.
- Client-side keyword/size/type filtering is acceptable only for the current local demo. For production, use a search service (Algolia, Typesense, ElasticSearch or Firestore + `array-contains` keywords) rather than downloading all products.
- The provided composite indexes cover published + category + price/addedAt and published + featured + addedAt queries. Add more indexes only when Firestore requests them.

## 5. Storage guidance

- Upload originals to `product-images/{productId}/{uuid}.{jpg|png|webp}`.
- Enforce the 5 MB size and image MIME checks in `storage.rules`.
- Generate optimized thumbnails/gallery derivatives (AVIF/WebP at approximately 160/400/800px) in a trusted Cloud Function or build pipeline; save the returned URLs in `products.images`.
- Reuse existing URLs when editing a product; only upload changed files.
- Provide a fallback image for failed downloads. The local site already uses an inline SVG fallback.
- Keep the browser-side resize/data-URL workflow only as a local-demo fallback; production uploads should go directly to Storage.

## 6. Client code changes still required

The repository does not yet contain a Firebase data adapter. To activate Firebase:

1. Add the Firebase JS SDK (modular v10+) and initialize it from `js/firebase-config.js`.
2. Replace `admin/js/store.js` with Firestore/Auth/Storage calls while keeping the same method names used by `admin/js/app.js` where practical.
3. Replace the localStorage read in `js/catalog.js` with Firestore queries, preserving the normalized public product shape.
4. Add an admin login screen and route guard using Firebase Auth; hide `/admin/` management controls from unauthenticated users.
5. Replace browser `FileReader`/canvas data URLs in the admin upload flow with `uploadBytes`/`getDownloadURL` and generated thumbnail URLs.
6. Add loading, empty and error states around every Firestore query and Storage upload. The local demo already has loading feedback for image processing and instant catalogue rendering.
7. Verify that the `admin` custom claim is present before any write.

## 7. Security notes

- Rules are not filters: every public list query must constrain `published == true`.
- `admins/{uid}` documents are readable only by their owner and are not writable from the client.
- Custom claims must be set with the Admin SDK on a server; never from browser JavaScript.
- No service-account key, Admin SDK credential or private key belongs in this repository, `dist/`, environment variables exposed to the browser, or chat.
- The `firebase-config.example.js` values are public web identifiers, not secrets. Security still depends on the deployed rules and Auth claims.

## 8. Current conversation state

Supabase is connected to this Arena conversation but turned off. If a live Auth/database/storage backend is needed and Firebase is not available, turn Supabase on in Arena; no new connection is needed. The work here does not use or deploy to any connector, and no Firebase project credentials were supplied.
