# Architecture & Codebase Reference — DigiDreams Mini-POS

Single-source-of-truth technical reference for **DigiDreams Mini-POS** (`digidreams-cafe`). Designed so any AI coding agent or engineer can navigate the codebase, respect architectural boundaries, avoid platform pitfalls, and verify changes without guessing.

---

## 1. Project Overview & Companion Docs

**DigiDreams Mini-POS** is a point-of-sale web application for **DigiDreams Cafe & Coworking Space** (Sukoharjo/Solo, open 09:00–02:00). A cashier uses the single-screen POS (`/`), filters or searches products across coffee, non-coffee, food, and coworking passes, manages a client-side cart, optionally applies a server-validated promo code, submits payment (`CASH` or `QRIS`) via a concurrency-safe database transaction, and prints or views an 80mm thermal receipt (modal on `/` or standalone `/receipt/[invoice]`).

### Companion Documentation

| Document | Purpose |
| --- | --- |
| [`AGENTS.md`](../AGENTS.md) | Repository-wide agent rules, Next.js version warning, skill paths, and summary architecture conventions. |
| [`GLOSSARY.md`](../GLOSSARY.md) | Canonical domain terms (`Order`, `Cart`, `Order Item`, `Receipt`, `Product`, `Category`, `Stock`, `Coworking Pass`, `Subtotal`, `Promo`, `Discount`, `PPN`, `Total`, `Invoice Number`, `Payment Method`) and synonyms to avoid. |
| [`DESIGN.md`](../DESIGN.md) | Visual system sampled from `digidreams.id`: palette (`#1664fe` primary, `#10b981` success, `#0f172a` ink, `#ffffff` paper, `#94a3b8` muted, `#f59e0b` warning, `#ef4444` danger), `Inter` + `tabular-nums` + monospace receipt, flat-surface discipline, and forbidden UI patterns. |
| [`docs/adr/0001-pin-prisma-7-sqlite.md`](./adr/0001-pin-prisma-7-sqlite.md) | Accepted ADR explaining why Prisma `7.10.1` + SQLite (`@prisma/adapter-better-sqlite3`) is pinned instead of the scaffolded Prisma 8 RC. |
| [`docs/agents/`](./agents/) | Agent workflow guides: [`domain.md`](./agents/domain.md), [`issue-tracker.md`](./agents/issue-tracker.md), and [`triage-labels.md`](./agents/triage-labels.md). |

---

## 2. Tech Stack & Critical Platform Constraints (Gotchas)

| Layer | Package / Version | Key Configuration & Gotchas |
| --- | --- | --- |
| Framework | `next` `16.4.6` (App Router) | `cacheComponents: true` & `partialPrefetching: true` in `next.config.ts`. See **Cache Components** gotcha below. |
| UI Runtime | `react` `19.3.0`, `react-dom` `19.3.0` | Server Components by default; interactive hooks/state live in `"use client"` components and `features/*/hooks/`. |
| Language | `typescript` `^5` | `tsconfig.json`: `"strict": true`, `"allowImportingTsExtensions": true`, `"moduleResolution": "bundler"`, `"paths": { "@/*": ["./*"] }`. `allowImportingTsExtensions` lets `.test.ts` files import `.ts` targets directly under `tsx`. |
| Styling | `tailwindcss` `4.3.3`, `@tailwindcss/turbopack` `4.3.3`, `tw-animate-css` `^1.4.0` | `next.config.ts` binds `*.css` via Turbopack loader `@tailwindcss/turbopack`. Design tokens and `@media print` thermal styles live in `app/globals.css`. |
| UI Primitives | `@base-ui/react` `^1.9.0`, `shadcn` `^4.23.0` (`base-nova`), `lucide-react` `^1.78.0`, `class-variance-authority` `^0.7.1`, `cn` `^0.5.2` | Installed into `components/ui/` (`components.json`: `style: "base-nova"`, `rsc: true`, `iconLibrary: "lucide"`). Note Base UI `DialogTrigger` uses `render={<button ... />}` rather than Radix `asChild`. |
| Database / ORM | `prisma` `7.10.1`, `@prisma/client` `7.10.1`, `@prisma/adapter-better-sqlite3` `7.10.1`, `better-sqlite3` `13.2.0` | **Prisma 7 configuration**: connection URL comes from `prisma.config.ts` (`process.env.DATABASE_URL ?? "file:./prisma/dev.db"`), **not** from `prisma/schema.prisma`. Generated client outputs to `lib/generated/prisma/` (gitignored; never hand-edited). Requires Node.js `>= 22.18` and `allowBuilds` in `pnpm-workspace.yaml`. |
| Package Manager | `pnpm@12.18.0` | Uses `pnpm-workspace.yaml` to approve native builds for `prisma`, `@prisma/engines`, `@prisma/client`, and `better-sqlite3`. |
| Test Runner | `tsx` `^4.23.15` + Node `node:test` / `node:assert/strict` | `pnpm test` runs `tsx --test "lib/**/*.test.ts" "features/**/*.test.ts"` (48 tests across 6 files). |

### Critical Gotchas

1. **Next.js `cacheComponents: true` & `await connection()`**:
   - Because `next.config.ts` enables `cacheComponents: true` and `partialPrefetching: true`, any uncached database read during rendering fails the build (`Route "..." encountered uncached or runtime data during prerendering`) unless it opts into request-time execution.
   - Every server query in `action/queries.ts` (`getCatalog` in `features/catalog/action/queries.ts`, `getReceipt` in `features/receipt/action/queries.ts`) calls `await connection()` from `next/server` before touching `prisma`.
   - Async Server Components calling those queries are wrapped in `<Suspense>` (`<Catalog />` in `app/(pos)/page.tsx` and `<ReceiptContent />` in `app/receipt/[invoice]/page.tsx`).
   - Dynamic routes under `cacheComponents: true` require `generateStaticParams` at build time: `app/receipt/[invoice]/page.tsx` exports `generateStaticParams()` returning a placeholder `[{ invoice: "INV-0000-000" }]`.

2. **Prisma 7 Client Generation & `globalThis` Singleton**:
   - `prisma/schema.prisma` sets `output = "../lib/generated/prisma"`. If `lib/generated/prisma/` is missing (e.g. fresh clone), run `pnpm db:migrate` or `pnpm exec prisma generate`.
   - `lib/db.ts` instantiates `new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) })` and caches it on `globalThis` when `NODE_ENV !== "production"`.
   - `prisma migrate reset` may be blocked by Prisma's AI-agent safety guard; if needed, delete `prisma/dev.db` and run `pnpm exec prisma migrate deploy && pnpm db:seed`.

3. **Next.js `images` Configuration (`next.config.ts`)**:
   - `images.dangerouslyAllowLocalIP: true` is enabled.
   - `images.remotePatterns` permits `https://yynwzhiazwhtnrdbobyd.supabase.co/storage/v1/object/public/product-images/**` and `https://images.unsplash.com/**`. Adding product images from any other domain requires updating `next.config.ts`.

---

## 3. Directory Map & File-by-File Reference

```text
app/                        Next.js App Router routes, root layout, global CSS
components/ui/              shadcn/Base UI primitives (no domain logic)
features/                   Self-contained domain modules
  cart/                     Client cart state, context, sidebar, mobile sheet, line/summary UI
  catalog/                  Server catalog query, pure filter, filter hook, catalog screen/cards
  promo/                    Server promo lookup action, pure eligibility & revalidation logic, form
  checkout/                 Server checkout action, transactional DB checkout, hook, payment bar
  receipt/                  Server receipt query, thermal receipt view, receipt modal
  layout/                   POS top header
lib/                        Cross-feature infrastructure & pure utilities (db, money, format, utils)
prisma/                     SQLite schema, migrations, seed script, seed catalog data
docs/                       Architecture reference, ADRs, agent workflow docs
```

### `app/`

| File | Role | Primary Exports / Responsibilities |
| --- | --- | --- |
| `app/layout.tsx` | Root Layout | `metadata` (`"DigiDreams POS"`), `RootLayout` (`<html lang="id">`, loads `Inter`, `Geist`, `Geist_Mono`, sets `<body className="h-dvh overflow-hidden">`). |
| `app/globals.css` | Global Styles | Tailwind v4 imports, light/dark OKLCH CSS variables, `@theme inline`, `[data-slot="scroll-area-viewport"]` touch-scroll rules, and `@media print` 80mm thermal CSS. |
| `app/(pos)/layout.tsx` | POS Route Group Layout | `PosLayout` (Server Component): wraps `CartProvider`, renders `PosHeader`, `<main data-print="hide">`, `{children}`, and `CartSidebar` in a `lg:grid-cols-[1fr_360px]` shell. |
| `app/(pos)/page.tsx` | POS Main Page (`/`) | `PosPage` wrapping async Server Component `Catalog` in `<Suspense>`; fetches `getCatalog()` and renders `<CatalogScreen catalog={catalog} />`. |
| `app/receipt/[invoice]/page.tsx` | Standalone Receipt Page | `generateStaticParams` (`[{ invoice: "INV-0000-000" }]`), `ReceiptPage` wrapping `ReceiptContent` in `<Suspense>`; decodes `invoice`, calls `getReceipt`, triggers `notFound()` if missing, renders `<Receipt />`. |

### `components/ui/`

Shared UI primitives generated via `shadcn` (`base-nova` style) over `@base-ui/react`:

| File | Primary Exports |
| --- | --- |
| `components/ui/badge.tsx` | `Badge`, `badgeVariants` |
| `components/ui/button.tsx` | `Button`, `buttonVariants` |
| `components/ui/dialog.tsx` | `Dialog`, `DialogClose`, `DialogContent`, `DialogDescription`, `DialogFooter`, `DialogHeader`, `DialogOverlay`, `DialogPortal`, `DialogTitle`, `DialogTrigger` |
| `components/ui/input.tsx` | `Input` |
| `components/ui/scroll-area.tsx` | `ScrollArea`, `ScrollBar` |
| `components/ui/separator.tsx` | `Separator` |

### `lib/` (Cross-Feature Infrastructure)

| File | Role | Primary Exports |
| --- | --- | --- |
| `lib/db.ts` | Database Singleton | `prisma` (`PrismaClient` backed by `PrismaBetterSqlite3`) |
| `lib/format.ts` | Currency Formatter | `formatRupiah(amount: number): string` (`"Rp" + amount.toLocaleString("id-ID")`) |
| `lib/money.ts` | Pure Pricing Math | `CartLine`, `PromoLike`, `Totals`, `computeTotals(lines, promo, now?)` |
| `lib/money.test.ts` | Unit Tests | 11 tests covering `computeTotals` |
| `lib/utils.ts` | Classname Utility | `cn` (re-exported from `"cn"`) |
| `lib/generated/prisma/` | Generated ORM Client | Gitignored Prisma 7 client generated from `prisma/schema.prisma` |

### `features/`

#### `features/cart/`

| File | Layer | Primary Exports |
| --- | --- | --- |
| `features/cart/types.ts` | Types | `CartProduct`, `CartLineState` |
| `features/cart/lib/cart.ts` | Pure Logic | `addToCart(lines, product)`, `setQuantity(lines, productId, quantity)` |
| `features/cart/lib/cart.test.ts` | Unit Tests | 7 tests for `addToCart` and `setQuantity` |
| `features/cart/hooks/use-cart.ts` | Hook (`"use client"`) | `useCartState()`, `Cart` type (`lines`, `promo`, `quantityOf`, `clear`, `add`, `setQuantity`, `increment`, `decrement`, `remove`, `setPromo`, `clearPromo`) |
| `features/cart/context/cart-context.tsx` | Context (`"use client"`) | `CartProvider`, `useCart()` |
| `features/cart/components/cart-item.tsx` | Item Presenter (`"use client"`) | `CartItemProps`, `CartItem` |
| `features/cart/components/cart-list.tsx` | List Presenter | `CartListProps`, `CartList` |
| `features/cart/components/cart-mobile.tsx` | Mobile Parent/Sheet (`"use client"`) | `CartMobileBarProps`, `CartMobileBar` |
| `features/cart/components/cart-sidebar.tsx` | Parent Container (`"use client"`) | `CartSidebar` |
| `features/cart/components/cart-summary.tsx` | Presenter | `CartSummary` |

#### `features/catalog/`

| File | Layer | Primary Exports |
| --- | --- | --- |
| `features/catalog/types.ts` | Types | `ProductView`, `Catalog` |
| `features/catalog/action/queries.ts` | Server Queries | `getCatalog(): Promise<Catalog>` (calls `await connection()`) |
| `features/catalog/lib/filter.ts` | Pure Logic | `ALL` (`"all"`), `filterProducts(products, categorySlug, query)` |
| `features/catalog/lib/filter.test.ts` | Unit Tests | 6 tests for `filterProducts` |
| `features/catalog/hooks/use-catalog-filter.ts` | Hook (`"use client"`) | `useCatalogFilter(products)` (`useDeferredValue` on search query) |
| `features/catalog/components/catalog-header.tsx` | Presenter (`"use client"`) | `CatalogHeader` (search input + category tabs) |
| `features/catalog/components/catalog-screen.tsx` | Parent Container (`"use client"`) | `CatalogScreen` |
| `features/catalog/components/product-card.tsx` | Item Presenter (`"use client"`) | `ProductCard` (card + product detail `Dialog`) |
| `features/catalog/components/product-grid.tsx` | List Presenter | `ProductGridProps`, `ProductGrid` |

#### `features/promo/`

| File | Layer | Primary Exports |
| --- | --- | --- |
| `features/promo/types.ts` | Types | `PromoLike` (re-exported), `ActivePromo`, `PromoCheck`, `PromoResult` |
| `features/promo/action/actions.ts` | Server Action (`"use server"`) | `PromoResult` (re-exported), `applyPromo(code, subtotal)` |
| `features/promo/lib/promo.ts` | Pure Logic | `PromoCheck` (re-exported), `PROMO_MESSAGE`, `checkPromo(promo, subtotal, now)` |
| `features/promo/lib/promo.test.ts` | Unit Tests | 7 tests for `checkPromo` |
| `features/promo/lib/promo-revalidate.ts` | Pure Logic | `ActivePromo` (re-exported), `revalidatePromo(promo, subtotal)` |
| `features/promo/lib/promo-revalidate.test.ts` | Unit Tests | 4 tests for `revalidatePromo` |
| `features/promo/components/promo-form.tsx` | UI (`"use client"`) | `PromoForm` |

#### `features/checkout/`

| File | Layer | Primary Exports |
| --- | --- | --- |
| `features/checkout/types.ts` | Types | `PaymentMethod` (`"CASH" \| "QRIS"`), `CheckoutInput`, `CheckoutResult`, `CheckoutActionState` |
| `features/checkout/action/actions.ts` | Server Action (`"use server"`) | `submitOrder(input)` |
| `features/checkout/lib/checkout.ts` | Domain Transaction Logic | `PAYMENT_METHODS`, `formatInvoice(year, sequence)`, `checkout(db, input, now)` |
| `features/checkout/lib/checkout.test.ts` | Integration Tests | 13 tests running against temporary migrated SQLite DBs |
| `features/checkout/hooks/use-checkout.ts` | Hook (`"use client"`) | `useCheckout({ subtotal, onPaid })` |
| `features/checkout/components/payment-bar.tsx` | UI (`"use client"`) | `PaymentBar` |

#### `features/receipt/`

| File | Layer | Primary Exports |
| --- | --- | --- |
| `features/receipt/types.ts` | Types | `ReceiptView` |
| `features/receipt/action/queries.ts` | Server Queries | `getReceipt(invoiceNumber)` (calls `await connection()`) |
| `features/receipt/components/receipt-view.tsx` | Presenter | `Receipt` |
| `features/receipt/components/receipt-modal.tsx` | Dialog (`"use client"`) | `ReceiptModal` |

*(Empty scaffolded directories: `features/receipt/lib/`, `features/layout/action/`, `features/layout/lib/`.)*

#### `features/layout/`

| File | Layer | Primary Exports |
| --- | --- | --- |
| `features/layout/components/pos-header.tsx` | Presenter | `PosHeader` (renders `/logo-digidreams.png`, title, `data-print="hide"`) |

### `prisma/`

| File | Purpose |
| --- | --- |
| `prisma/schema.prisma` | Prisma 7 schema (`sqlite` provider, client output `../lib/generated/prisma`, 5 models). |
| `prisma/migrations/20261125045747_init/migration.sql` | Initial tables & indexes (`categories`, `products`, `orders`, `order_items`, `promos`). |
| `prisma/migrations/20261125165200_add_product_description/migration.sql` | Adds nullable `description` column to `products`. |
| `prisma/migrations/migration_lock.toml` | Prisma migration lock (`provider = "sqlite"`). |
| `prisma/seed.ts` | Upserts categories, products (preserves stock on existing products), and `DIGIZEN10` promo. |
| `prisma/seed-data.ts` | `SeedProduct` type, `CATEGORIES` (4), `PRODUCTS` (12). |

---

## 4. Architecture Rules & Layer Contracts

### Dependency Direction

Dependencies flow strictly downward:

```text
app/  ──▶  features/<domain>/  ──▶  lib/
                 │
                 └──▶ components/ui/
```

- **Global `lib/`** holds cross-feature infrastructure and pure utilities (`db.ts`, `format.ts`, `money.ts`, `utils.ts`, `generated/`). `lib/` must **never** import from `features/*` or `app/*`.
- **`features/<domain>/`** owns all domain types, queries, actions, hooks, context, pure domain logic, and components.

### Standard Feature Layers

| File / Folder | Contract |
| --- | --- |
| `types.ts` | Pure TypeScript types/interfaces imported by UI, `lib/`, `hooks/`, and `action/`. Keeps client code decoupled from server-only files. |
| `action/queries.ts` | Server-only read functions using `await connection()` and `prisma`. **Never** add `"use server"` to read queries. |
| `action/actions.ts` | `"use server"` mutations and server validations callable from Client Components. |
| `lib/` | Pure, framework-free domain logic (`*.ts`) with co-located `*.test.ts` unit/integration tests. |
| `hooks/` | `"use client"` React hooks encapsulating local state or Server Action orchestration (`use-cart.ts`, `use-catalog-filter.ts`, `use-checkout.ts`). |
| `context/` | Thin React Context providers wiring a feature hook across a route layout (`cart-context.tsx`). |
| `components/` | UI presenters and parent containers. |

### Component Composition: Item – List – Parent

Applied consistently to list and grid UIs:

- **Item Presenter** (`CartItem`, `ProductCard`): Pure UI for a single item receiving explicit data and callback props (`onIncrement`, `onDecrement`, `onRemove`, `onAdd`). Never reads global context (`useCart()`) directly.
- **List Presenter** (`CartList`, `ProductGrid`): Accepts `{ children, isEmpty, className }`. Owns only the empty state and the `<ul>` list/grid wrapper. Never calls `.map(...)`, reads global state, or renders `ScrollArea`.
- **Parent Container** (`CartSidebar`, `CartMobileBar`, `CatalogScreen`): Owns `.map(...)`, `ScrollArea`, state/context wiring (`useCart()`), and overall layout composition.

### ScrollArea Empty-Centering & Mobile Bottom Clearance

1. **Empty-State Vertical Centering**: Base UI `ScrollArea` wraps children inside a scrollable viewport element where `flex-1` vertical centering collapses or behaves unpredictably. Therefore, `CartSidebar` renders `<CartList isEmpty />` **outside** `<ScrollArea>` (directly inside the `flex min-h-0 flex-1 flex-col` aside body) when `isEmpty` is true, and mounts `<ScrollArea>` wrapping `<CartList isEmpty={false}>` only when items exist.
2. **Responsive Mobile Bottom Clearance**: `app/(pos)/layout.tsx` remains a Server Component with no hardcoded bottom padding. Instead, `CatalogScreen` reads `cart.lines.length` and conditionally applies `pb-[76px] lg:pb-1` to the `ProductGrid` wrapper inside `ScrollArea` only when `cart.lines.length > 0`, ensuring the fixed `lg:hidden` `CartMobileBar` never obscures the bottom row of products.

### Thermal Receipt Print CSS

- `PosHeader` and `<main>` in `app/(pos)/layout.tsx` carry `data-print="hide"`.
- `@media print` in `app/globals.css`:
  - Sets `@page { size: 80mm auto; margin: 4mm; }` and resets `html, body` to `height: auto !important; overflow: visible !important; background: #fff !important; color: #000 !important;`.
  - Hides `[data-print="hide"]`, `[data-slot="dialog-overlay"]`, `[data-slot="dialog-close"]`, and `[data-slot="scroll-area-scrollbar"]`.
  - Flattens `[data-slot="dialog-content"]` and its nested `[data-slot="scroll-area"]` / `[data-slot="scroll-area-viewport"]` (`position: static`, `height: auto`, `max-height: none`, `overflow: visible`, zero shadow/border) so `window.print()` from `ReceiptModal` prints multi-item receipts cleanly without clipping.

---

## 5. Database Schema & Seed Data

Defined in `prisma/schema.prisma` (SQLite):

| Model (Table) | Fields & Types | Constraints / Indexes / Relations |
| --- | --- | --- |
| `Category` (`categories`) | `id` `Int @id @default(autoincrement())`, `name` `String`, `slug` `String` | `name` `@unique`, `slug` `@unique`; `products` (`Product[]`). |
| `Product` (`products`) | `id` `Int @id @default(autoincrement())`, `name` `String`, `slug` `String`, `categoryId` `Int`, `price` `Int`, `stock` `Int @default(0)`, `description` `String?`, `imageUrl` `String?` | `slug` `@unique`; `@@index([categoryId])`; `category` FK -> `Category.id`; `orderItems` (`OrderItem[]`). |
| `Order` (`orders`) | `id` `Int @id @default(autoincrement())`, `invoiceNumber` `String`, `subtotal` `Int`, `discount` `Int @default(0)`, `tax` `Int`, `total` `Int`, `paymentMethod` `String`, `status` `String @default("PAID")`, `createdAt` `DateTime @default(now())` | `invoiceNumber` `@unique`; `items` (`OrderItem[]`). |
| `OrderItem` (`order_items`) | `id` `Int @id @default(autoincrement())`, `orderId` `Int`, `productId` `Int`, `quantity` `Int`, `unitPrice` `Int`, `subtotal` `Int` | `@@index([orderId])`, `@@index([productId])`; `order` FK -> `Order.id` with `onDelete: Cascade`; `product` FK -> `Product.id`. |
| `Promo` (`promos`) | `id` `Int @id @default(autoincrement())`, `code` `String`, `type` `String`, `value` `Int`, `minOrder` `Int @default(0)`, `isActive` `Boolean @default(true)`, `startsAt` `DateTime?`, `endsAt` `DateTime?` | `code` `@unique`. `type` is `"PERCENT"` or `"FIXED"`. |

### Seed Data (`prisma/seed.ts` & `prisma/seed-data.ts`)

- **Categories (4)**: `coffee` (`Coffee`), `non-coffee` (`Non-Coffee`), `food` (`Food`), `coworking` (`Coworking`).
- **Products (12)**: 4 Coffee (`Butterscotch Legit` Rp20.000, `Americano Reserve Arabika` Rp15.000, `Cappuccino Creamy` Rp20.000, `Salted Caramel` Rp20.000), 3 Non-Coffee (`Creamy Kyoto Matcha Latte` Rp20.000, `Red Velvet` Rp18.000, `Chocolate` Rp20.000), 3 Food (`Nasi Ayam Katsu` Rp25.000, `Mix Platter` Rp22.000, `Nasi Goreng Ayam` Rp22.000), 2 Coworking (`Paket Coworking Pelajar` Rp8.000, `Paket Coworking Full Day` Rp45.000). Re-running `pnpm db:seed` updates product attributes without overwriting `stock` on existing rows.
- **Promo (1)**: `DIGIZEN10` — `type: "PERCENT"`, `value: 10`, `minOrder: 50_000`, `isActive: true`.

---

## 6. End-to-End Runtime Data Flows & Business Invariants

### A. Catalog Load & Filter Flow

1. `app/(pos)/page.tsx` renders `<Suspense>` around async `<Catalog />`.
2. `getCatalog()` (`features/catalog/action/queries.ts`) calls `await connection()`, fetches `categories` (ordered by `id asc`) and `products` (ordered by `categoryId asc, name asc`), and flattens `category` into `categorySlug` and `categoryName` (`ProductView`).
3. `CatalogScreen` (`features/catalog/components/catalog-screen.tsx`) binds `useCart()` and `useCatalogFilter(catalog.products)`.
4. `useCatalogFilter` uses `useDeferredValue(query)` and `filterProducts(products, category, deferredQuery)` (`ALL = "all"`, case-insensitive substring match on `product.name` with `.trim()`).
5. `CatalogScreen` maps `visible` onto `<ProductGrid>` / `<ProductCard>`, passing `inCart={cart.quantityOf(product.id)}` so `available = product.stock - inCart` disables adding past available stock and opens the product detail dialog on image click.

### B. Cart State & Pricing Math

1. `app/(pos)/layout.tsx` wraps the POS route in `<CartProvider>` (`features/cart/context/cart-context.tsx`), backed by `useCartState()` (`features/cart/hooks/use-cart.ts`).
2. `addToCart` and `setQuantity` (`features/cart/lib/cart.ts`) enforce stock invariants client-side:
   - Adding a product with `stock <= 0` is a no-op.
   - Adding an existing product increments up to `product.stock`.
   - `setQuantity` clamps to `[0, l.product.stock]` and drops the line when `qty === 0`.
3. `CartSidebar` computes:
   - `subtotal` = sum of `l.product.price * l.quantity`.
   - `promo = revalidatePromo(cart.promo, subtotal)`.
   - `totals = computeTotals(lines, promo?.data ?? null)` (`lib/money.ts`).
4. **Pricing Math (`lib/money.ts`, integer Rupiah)**:
   - `TAX_RATE = 0.1` (PPN 10%).
   - `subtotal = Σ (price × quantity)`.
   - `discount`: applied only if `promo` passes `isPromoEligible(promo, subtotal, now)` (`isActive`, `subtotal >= minOrder`, and if `startsAt`/`endsAt` are present then `now` is supplied and within `[startsAt, endsAt]`). `PERCENT` computes `Math.round((subtotal * promo.value) / 100)`; `FIXED` uses `promo.value`. Result is clamped to `[0, subtotal]` so totals never go negative.
   - `tax = Math.round((subtotal - discount) * 0.1)`.
   - `total = subtotal - discount + tax`.

### C. Promo Validation Flow

1. User enters a code in `PromoForm` (`features/promo/components/promo-form.tsx`) and submits.
2. `applyPromo(code, subtotal)` (`features/promo/action/actions.ts`, `"use server"`) trims and uppercases `code`, queries `prisma.promo.findUnique`, and evaluates `checkPromo(promo, subtotal, new Date())` (`features/promo/lib/promo.ts`).
3. `checkPromo` checks eligibility in strict priority order and returns `{ ok: false, reason }` mapped to Bahasa Indonesia messages in `PROMO_MESSAGE`:
   - `UNKNOWN` -> `"Kode promo tidak ditemukan."`
   - `INACTIVE` -> `"Kode promo sudah tidak aktif."`
   - `NOT_STARTED` -> `"Kode promo belum berlaku."`
   - `EXPIRED` -> `"Kode promo sudah kedaluwarsa."`
   - `MIN_ORDER` -> `"Belum mencapai minimum belanja untuk promo ini."`
4. On success, `PromoForm` invokes `cart.setPromo(result.code, result.promo)`.
5. Whenever cart items change, `CartSidebar` runs `revalidatePromo(cart.promo, subtotal)` (`features/promo/lib/promo-revalidate.ts`), which stops applying the promo (and clears `activeCode` on `PromoForm`) if `!promo.data.isActive` or `subtotal < promo.data.minOrder`. `useCheckout` also exposes `promoBelowMinOrder` for user feedback, and the server re-checks eligibility at checkout time.

### D. Concurrency-Safe Checkout & Receipt Flow

1. Cashier selects `Tunai` (`CASH`) or `QRIS` (`QRIS`) in `PaymentBar` (`features/checkout/components/payment-bar.tsx`) and clicks **Bayar Sekarang**.
2. `useCheckout` (`features/checkout/hooks/use-checkout.ts`) invokes `submitOrder({ items, promoCode, paymentMethod })` (`features/checkout/action/actions.ts`, `"use server"`).
3. `submitOrder` delegates to `checkout(prisma, safe, new Date())` (`features/checkout/lib/checkout.ts`). **Server invariants**:
   - **Never trusts client data**: ignores client prices, totals, promo objects, and stock values.
   - Rejects empty carts (`EMPTY_CART`), payment methods outside `PAYMENT_METHODS` (`["CASH", "QRIS"]`), and non-integer or `<= 0` quantities (`INSUFFICIENT_STOCK`).
   - **Merges duplicate `productId` lines** into a `Map<number, number>` before reading products.
   - Fetches products from DB; rejects missing IDs (`UNKNOWN_PRODUCT`) and pre-checks `product.stock < quantity` (`INSUFFICIENT_STOCK`).
   - If `promoCode` is present, re-reads `promo` by uppercased code from DB and validates with `checkPromo(row, subtotal, now)` (`PROMO_REJECTED` on failure).
   - Recomputes `totals = computeTotals(..., promo, now)`.
   - Inside `db.$transaction(async (tx) => { ... })`:
     - Executes an **atomic conditional stock decrement** per line:
       ```ts
       tx.product.updateMany({
         where: { id: line.productId, stock: { gte: line.quantity } },
         data: { stock: { decrement: line.quantity } },
       })
       ```
     - If `updated.count === 0` (concurrent checkout exhausted stock), throws `InsufficientStockError` to roll back the entire transaction and returns `{ ok: false, error: "INSUFFICIENT_STOCK", ... }`.
     - Creates `Order` (`status: "PAID"`, `createdAt: now`, initial `invoiceNumber: ""`) with nested `OrderItem`s snapshotting `unitPrice` and `subtotal`.
     - Generates `invoiceNumber = formatInvoice(year, order.id)` (`INV-<year>-<3-digit-id>`, e.g. `INV-2026-007`) and updates the order row.
4. `submitOrder` immediately calls `getReceipt(result.order.invoiceNumber)` and returns `{ ok: true, invoiceNumber, orderId, receipt }` in the same roundtrip.
5. `useCheckout` calls `cart.clear()` and `onPaid(result.receipt)`, opening `ReceiptModal` (`features/receipt/components/receipt-modal.tsx`). Cashiers can also open `/receipt/[invoice]` directly.

---

## 7. Commands, Testing & Verification

### Package Scripts (`package.json`) & Typecheck

| Command | Action |
| --- | --- |
| `pnpm dev` | Start Next.js development server. |
| `pnpm build` | Run production Next.js build (Turbopack) including `cacheComponents` prerender checks. |
| `pnpm start` | Serve production build. |
| `pnpm lint` | Run ESLint (`eslint-config-next/core-web-vitals` + `typescript`). |
| `pnpm tsc --noEmit` | Run full TypeScript compiler check (`strict: true`, `noEmit: true`). |
| `pnpm test` | Run `tsx --test "lib/**/*.test.ts" "features/**/*.test.ts"` (all 48 tests). |
| `pnpm db:migrate` | Run `prisma migrate dev` (creates/updates SQLite DB and regenerates `lib/generated/prisma/`). |
| `pnpm db:seed` | Run `tsx prisma/seed.ts` (4 categories, 12 products, 1 promo). |
| `pnpm db:reset` | Run `prisma migrate reset --force` (destructive reset + migrate + seed). |

### Test Suite Inventory (48 Tests Across 6 Files)

| Test File | Tests | Scope & Notes |
| --- | --- | --- |
| `lib/money.test.ts` | 11 | `computeTotals`: empty cart, 10% PPN, `PERCENT` & `FIXED` promos, negative-total clamping, `minOrder`, inactive flag, date windows, missing `now` clock, half-up rounding. |
| `features/cart/lib/cart.test.ts` | 7 | `addToCart` & `setQuantity`: new line insert, duplicate merge, stock ceiling, zero-stock guard, clamping, zero removal, line isolation. |
| `features/catalog/lib/filter.test.ts` | 6 | `filterProducts`: `ALL` category, case-insensitive partial match, whitespace trimming, category slug filtering, combined filters, empty result. |
| `features/promo/lib/promo.test.ts` | 7 | `checkPromo`: `UNKNOWN`, eligible pass, `INACTIVE` precedence, `NOT_STARTED` vs `EXPIRED`, `MIN_ORDER` boundary (`49_999` vs `50_000`), active date window. |
| `features/promo/lib/promo-revalidate.test.ts` | 4 | `revalidatePromo`: `null`, retained when eligible, dropped below `minOrder`, dropped when `isActive: false`. |
| `features/checkout/lib/checkout.test.ts` | 13 | Integration tests against an isolated `mkdtempSync` temp SQLite database migrated via `node_modules/.bin/prisma migrate deploy` and `@prisma/adapter-better-sqlite3`: rejections (`EMPTY_CART`, `UNKNOWN_PRODUCT`, `INSUFFICIENT_STOCK` rollback, out-of-stock), order/item persistence, stock decrement, `unitPrice` snapshotting across subsequent price updates, promo validation, duplicate line merging, `INV-<year>-<seq>` uniqueness, and `QRIS` persistence. |

**Standard Verification Gate**: Before finishing any change, all four checks must exit `0`:
1. `pnpm tsc --noEmit`
2. `pnpm lint`
3. `pnpm test` (48/48 passing)
4. `pnpm build`

---

## 8. Code Style & New-Feature Blueprint

### Code Style Conventions

- **No prose or JSDoc comments** in `app/`, `features/`, and `lib/` (retain compiler or linter pragmas only when needed).
- **Formatting**: Omit semicolons in `features/` and `lib/` TypeScript modules; use `tabular-nums` on all prices, quantities, totals, and invoice numbers.
- **Language & Vocabulary**:
  - User-facing UI copy, error messages, and labels are in **Bahasa Indonesia** (matching existing screens and `Receipt`).
  - Domain identifiers and documentation follow `GLOSSARY.md` (`Order`, `Order Item`, `Product`, `Category`, `Stock`, `Promo`, `Discount`, `PPN`, `Total`, `Invoice Number`, `Payment Method`).
- **Visual Discipline (`DESIGN.md`)**: Flat surfaces (`#ffffff` paper, subtle borders), at most two saturated colors visible at once (`#1664fe` primary + one semantic status), no gradients, no glassmorphism, no decorative animations.

### New-Feature Blueprint (`features/<domain>/`)

When adding a new domain feature:

1. **Check `GLOSSARY.md` & `DESIGN.md`** first so naming and UI tokens match existing conventions.
2. **Create `features/<domain>/types.ts`** for shared DTOs/view models so client components never import server files.
3. **Add server reads in `features/<domain>/action/queries.ts`** (always start with `await connection()` and import `prisma` from `@/lib/db`; **no** `"use server"`). Wrap calling Server Components in `<Suspense>`.
4. **Add mutations in `features/<domain>/action/actions.ts`** with `"use server"` at the top; validate all inputs and re-read authoritative prices/stock/rules on the server.
5. **Put pure logic in `features/<domain>/lib/*.ts`** with co-located `*.test.ts` files imported with `.ts` extensions (`node:test` + `node:assert/strict`). Keep `lib/` free of React and Next.js imports.
6. **Add stateful client logic in `features/<domain>/hooks/use-*.ts`** (`"use client"`) and route-level shared state in `features/<domain>/context/*-context.tsx` when multiple subtrees need it.
7. **Structure UI under `features/<domain>/components/`** following **Item – List – Parent** (pure item presenter -> `{ children, isEmpty, className }` list presenter -> parent container owning `.map(...)`, `ScrollArea`, and context/hooks).
8. **Verify** with `pnpm tsc --noEmit`, `pnpm lint`, `pnpm test`, and `pnpm build`.
