# StackShop — Bug Fix Documentation

A Next.js 15 eCommerce product browsing app. This README documents all bugs identified and fixed, along with the reasoning behind each approach.

---

## Getting Started

```bash
yarn install
yarn dev
```

---

## Bugs Identified & Fixed

### Bug 1: Subcategory filter ignores selected category

**File:** `app/page.tsx`

**Problem:**
When a user selected a category, the subcategory dropdown fetched _all_ subcategories across all products instead of only those belonging to the selected category. The fetch was:

```ts
fetch(`/api/subcategories`)
```

The `/api/subcategories` route already supports a `?category=` query param (backed by `productService.getSubCategories(category)`), but the client never passed it.

**Fix:**
Pass `selectedCategory` as a URL-encoded query parameter:

```ts
fetch(`/api/subcategories?category=${encodeURIComponent(selectedCategory)}`)
```

**Why:** Subcategory options are meaningless if they span all categories. The API was already built to handle filtering — the client just wasn't using it. `encodeURIComponent` is used to safely handle category names that may contain special characters.

---

### Bug 2: Full product data passed as JSON in the URL

**File:** `app/page.tsx`, `app/product/page.tsx`

**Problem:**
Clicking a product navigated to:

```
/product?product={"stacklineSku":"...","title":"...","featureBullets":[...],"imageUrls":[...], ...}
```

This has several issues:
- **Security/privacy:** Sensitive product data is exposed in browser history, server logs, and referrer headers.
- **Reliability:** URL length limits (typically ~2,000 characters in practice) can be exceeded when products have many feature bullets or images, silently truncating or breaking the URL.
- **Stale data:** The URL snapshot becomes stale if product data changes — a user sharing the link would share old data.
- **XSS surface:** If any product field contained unescaped characters, JSON embedded in a URL can be a vector for injection.

**Fix:**
Navigate using only the product SKU:

```ts
// app/page.tsx
href={`/product?sku=${product.stacklineSku}`}
```

Then in the product detail page, fetch the full product from the existing `/api/products/[sku]` API route:

```ts
// app/product/page.tsx
fetch(`/api/products/${encodeURIComponent(sku)}`)
```

**Why:** The `/api/products/[sku]` route already existed and was unused by the UI. Using it means data is always fresh, URLs stay short and shareable, and no product data leaks into the browser's address bar or history. This is the standard REST pattern for a detail view.

---

### Bug 3: No error handling in fetch calls

**File:** `app/page.tsx`, `app/product/page.tsx`

**Problem:**
All `fetch()` calls had no `.catch()` handler. If any API request failed (network error, server crash, malformed response), the UI would silently hang:
- On the product list page, `setLoading(false)` was never called, so "Loading products..." would show forever.
- On the product detail page, the component would remain in a blank state with no user feedback.

**Fix:**
Added `.catch()` to all fetch chains that sets an error message and (on the products page) clears the loading state:

```ts
fetch(`/api/products?${params}`)
  .then((res) => {
    if (!res.ok) throw new Error('Failed to fetch products');
    return res.json();
  })
  .then((data) => { ... setLoading(false); })
  .catch(() => {
    setError('Failed to load products. Please try again.');
    setLoading(false);
  });
```

Error state is rendered as a visible message in the UI.

**Why:** The user must always get feedback. An infinite spinner is a worse experience than a clear error message, and it prevents the user from knowing whether to retry or navigate away.

---

### Bug 4: "Showing X products" didn't reflect the total result count

**File:** `app/page.tsx`

**Problem:**
The products API supports pagination via `limit` and `offset`, and returns both `products` (the current page) and `total` (total matching results). The UI hardcoded `limit=20` but only displayed `products.length`, so when there were more than 20 results, users saw "Showing 20 products" with no indication that more exist.

**Fix:**
Added a `total` state variable, populated from `data.total` in the API response, and updated the display:

```tsx
<p className="text-sm text-muted-foreground mb-4">
  Showing {products.length} of {total} products
</p>
```

**Why:** Users need to know whether they are seeing all results or a subset. "Showing 20 of 150 products" tells the user there are more items they might want to see.

---

### Bug 5: `useSearchParams` used without a Suspense boundary

**File:** `app/product/page.tsx`

**Problem:**
Next.js 13+ (App Router) requires that any client component calling `useSearchParams()` be wrapped in a `<Suspense>` boundary. Without it, Next.js cannot statically analyze the page and may throw a build-time error or produce incorrect behavior during SSR/SSG.

**Fix:**
Extracted the product detail logic into a `ProductDetail` inner component (which uses `useSearchParams`), and wrapped it in `<Suspense>` inside the exported page component:

```tsx
export default function ProductPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ProductDetail />
    </Suspense>
  );
}
```

**Why:** This is a Next.js 15 requirement. The `useSearchParams` hook reads from the URL at render time, and Suspense allows Next.js to handle the async nature of that read correctly during server rendering.

---

### Bug 6: `retailPrice` missing from Product type and not displayed

**File:** `lib/products.ts`, `app/product/page.tsx`

**Problem:**
The `sample-products.json` data includes a `retailPrice` field on every product (e.g., `149.99`), but the `Product` interface in `lib/products.ts` didn't declare it. As a result:
- TypeScript would treat the field as `unknown`, causing type errors if accessed.
- The product detail page had no price display at all, which is a significant UX gap for a shopping app.

**Fix:**
Added `retailPrice?: number` to the `Product` interface:

```ts
// lib/products.ts
export interface Product {
  ...
  retailPrice?: number;
  ...
}
```

Displayed it on the product detail page when present:

```tsx
{product.retailPrice !== undefined && (
  <p className="text-2xl font-semibold text-primary mb-2">
    ${product.retailPrice.toFixed(2)}
  </p>
)}
```

**Why:** Price is fundamental to any product page. The data was there — it just wasn't being used. Making it optional (`?`) is correct since we can't guarantee every future product will have a price.

---

### Bug 7: Page metadata left as Next.js scaffold defaults

**File:** `app/layout.tsx`

**Problem:**
The `<title>` and `<meta name="description">` still read "Create Next App" / "Generated by create next app" — the boilerplate from `create-next-app`. This affects browser tab labels, search engine indexing, and social sharing previews.

**Fix:**

```ts
export const metadata: Metadata = {
  title: "StackShop",
  description: "Browse and discover products on StackShop",
};
```

**Why:** Correct metadata is baseline SEO hygiene and affects user trust (a tab saying "Create Next App" signals an unfinished product).

---

### Bug 8: "Clear Filters" button doesn't visually reset the category Select

**File:** `app/page.tsx`

**Problem:**
Clicking "Clear Filters" reset the React state correctly (products refetched with no filters applied), but the category dropdown continued to display the previously selected value instead of reverting to its "All Categories" placeholder.

The state was typed as `string | undefined` and reset to `undefined` on clear:

```ts
const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);

// on clear:
setSelectedCategory(undefined);
```

The Radix UI `Select` component treats `value={undefined}` as switching from controlled to **uncontrolled** mode. Once uncontrolled, it manages its own internal state and ignores React state changes entirely — so the dropdown label never updated despite the state being reset.

**Fix:**
Changed state type from `string | undefined` to plain `string`, using `""` (empty string) as the "no selection" sentinel:

```ts
// before
const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);

// after
const [selectedCategory, setSelectedCategory] = useState("");
```

On clear, reset to `""` instead of `undefined`:

```ts
onClick={() => {
  setSearch("");
  setSelectedCategory("");
  setSelectedSubCategory("");
}}
```

Radix Select with `value=""` finds no matching `SelectItem` and correctly falls back to rendering the placeholder text. All downstream logic (`if (selectedCategory)` guards, API param construction) continues to work unchanged since `""` is falsy.

**Why:** This is a known Radix UI controlled component gotcha. The `undefined` vs `""` distinction matters: `undefined` opts out of controlled mode entirely, while `""` stays controlled but matches nothing — which is the correct behavior for a "nothing selected" state.

---

### Bug 9: Second Amazon image CDN hostname not allowlisted

**File:** `next.config.ts`

**Problem:**
`next.config.ts` only allowlisted one Amazon image hostname:

```ts
remotePatterns: [
  { protocol: 'https', hostname: 'm.media-amazon.com' },
],
```

Products on later pages reference a second Amazon CDN — `images-na.ssl-images-amazon.com`. Next.js `<Image>` blocks any hostname not explicitly listed, throwing a runtime error and crashing the page when those products were rendered:

```
Invalid src prop ... hostname "images-na.ssl-images-amazon.com" is not configured under images in your next.config.js
```

This bug was hidden on page 1 (all page-1 products happened to use `m.media-amazon.com`) and only surfaced once pagination was added and later pages became reachable.

**Fix:**
Added the second hostname to `remotePatterns`:

```ts
remotePatterns: [
  { protocol: 'https', hostname: 'm.media-amazon.com' },
  { protocol: 'https', hostname: 'images-na.ssl-images-amazon.com' },
],
```

**Why:** Next.js requires explicit hostname allowlisting as a security measure to prevent image proxying from arbitrary origins. Both Amazon CDN hostnames need to be present since the product data uses both.

---

### Improvement 1: Pagination

**Files:** `app/page.tsx`

**What was missing:**
The API already accepted `limit` and `offset` and returned a `total` count, but the UI only ever fetched the first 20 results with no way to see the rest.

**Implementation:**

Added a `LIMIT = 20` constant and `currentPage` state. The products fetch now computes `offset = (currentPage - 1) * LIMIT` and passes it to the API:

```ts
params.append("limit", String(LIMIT));
params.append("offset", String((currentPage - 1) * LIMIT));
```

A `getPaginationRange` helper produces the array of page numbers/ellipses to render, keeping the UI compact regardless of total page count (e.g. `1 … 4 5 6 … 25`). The pagination bar only renders when `totalPages > 1`.

Page resets to 1 whenever a filter or search changes, so users never land on a page that doesn't exist for the new result set. The result counter was also updated to show a range: "Showing 1–20 of 500 products".

---

### Improvement 2: Debounced search + expanded search fields

**Files:** `app/page.tsx`, `lib/products.ts`

**Problems:**

1. **No debounce:** Every keystroke immediately fired an API request. For a search box this means potentially dozens of in-flight requests for a single query, wasting network and causing flickering results.

2. **Narrow search scope:** The search only matched against `title`, `categoryName`, and `subCategoryName`. Users couldn't find a product by its retailer SKU or by a keyword from its feature description.

**Fix — debounce:**

Added a `debouncedSearch` state that updates 400ms after the user stops typing, using a `useEffect` cleanup to cancel the timer on each keystroke:

```ts
useEffect(() => {
  const timer = setTimeout(() => {
    setDebouncedSearch(search);
    setCurrentPage(1);
  }, 400);
  return () => clearTimeout(timer);
}, [search]);
```

The products fetch depends on `debouncedSearch` instead of `search`, so the API is only called once the user pauses. The page also resets to 1 when the debounced value settles.

**Fix — expanded fields:**

Added `retailerSku` and `featureBullets` to the search filter in `lib/products.ts`:

```ts
filtered = filtered.filter(
  (p) =>
    p.title.toLowerCase().includes(searchLower) ||
    p.categoryName.toLowerCase().includes(searchLower) ||
    p.subCategoryName.toLowerCase().includes(searchLower) ||
    p.retailerSku.toLowerCase().includes(searchLower) ||
    p.featureBullets.some((b) => b.toLowerCase().includes(searchLower))
);
```

Users can now search for a retailer's part number directly, or find products by a feature keyword (e.g. "waterproof" or "USB-C").

---

## Summary of Changes

| # | File | Change |
|---|------|--------|
| 1 | `app/page.tsx` | Pass `category` query param to `/api/subcategories` fetch |
| 2 | `app/page.tsx` | Navigate to product detail using SKU only (not JSON-in-URL) |
| 3 | `app/page.tsx` | Add `.catch()` error handling + `error` state with user-visible message |
| 4 | `app/page.tsx` | Track `total` from API response; show "Showing X of Y products" |
| 5 | `app/product/page.tsx` | Wrap `useSearchParams` usage in `<Suspense>` boundary |
| 5 | `app/product/page.tsx` | Fetch product from `/api/products/[sku]` instead of parsing URL JSON |
| 5 | `app/product/page.tsx` | Add loading and error states to product detail view |
| 6 | `lib/products.ts` | Add `retailPrice?: number` to `Product` interface |
| 6 | `app/product/page.tsx` | Display price on product detail page |
| 7 | `app/layout.tsx` | Update `metadata` title and description from scaffold defaults |
| 8 | `app/page.tsx` | Fix "Clear Filters" not resetting Select by using `""` instead of `undefined` |
| 9 | `next.config.ts` | Add `images-na.ssl-images-amazon.com` to image hostname allowlist |
| 10 | `app/page.tsx`, `lib/products.ts` | Add pagination and improve search (debounce + expanded fields) |
