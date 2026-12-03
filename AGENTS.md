<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical roles, default strings: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Architecture Conventions

For full project structure, data flows, database schema, platform constraints, and test inventory, read `docs/ARCHITECTURE.md`.

### Feature & Global `lib/` Boundaries

- Domain code lives under `features/<domain>/` (`cart`, `catalog`, `promo`, `checkout`, `receipt`, `layout`).
- Global `lib/` holds cross-feature infrastructure and pure utilities only (`db.ts`, `format.ts`, `money.ts`, `utils.ts`, `generated/`); dependencies flow strictly `app -> features -> lib`.

### Component Composition: Item – List – Parent

Apply to list and grid UIs (e.g. `CartItem`/`CartList`/`CartSidebar`/`CartMobileBar`, `ProductCard`/`ProductGrid`/`CatalogScreen`):
- **Item Presenter**: Pure UI for a single item with explicit callback props; keeps global context out of item components.
- **List Presenter**: Pure presenter accepting `{ children, isEmpty, className }` for empty state and list/grid wrapper only; parent containers own `.map(...)`, global state, and `ScrollArea`.
- **Parent Container**: Owns data mapping, `ScrollArea`, state/context wiring, and overall layout composition.

### Feature Layers

- `types.ts`: Domain and view types imported by UI, `lib/`, `hooks/`, `data/`, and `action/` so client code imports types without touching server files.
- `data/queries.ts`: Server-only read queries using `await connection()` and `prisma` (no `"use server"`).
- `action/actions.ts`: `"use server"` mutations and server validations callable from client code.
- `lib/`: Pure, framework-free domain logic with co-located `*.test.ts` (run by `pnpm test`).
- `hooks/`: `"use client"` stateful React hooks encapsulating feature state or Server Action orchestration (`use-cart.ts`, `use-catalog-filter.ts`, `use-checkout.ts`).
- `context/`: Thin React Context providers wiring a feature hook across a route layout (`cart-context.tsx`).

### Code Style

- Keep `app/`, `features/`, and `lib/` free of prose and JSDoc comments (retain compiler or linter pragmas only when needed).
