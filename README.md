# Zoid shop (React + Vite + TypeScript + Tailwind CSS)

A strict 1:1 port of the single-file `Zoid final .html` source of truth into React 18, Vite, TypeScript (strict mode), and Tailwind CSS.

## Getting Started

```bash
npm install
npm run dev      # Start development server
npm run build    # Type-check with tsc -b and build for production
npm run preview  # Preview the production build locally
```

## Folder Structure

```text
├── index.html                  # Google Fonts link + root mount
├── tailwind.config.ts          # Design tokens mapped to theme colors & fonts
├── postcss.config.js
├── tsconfig.json               # Strict TypeScript config
├── vite.config.ts
└── src/
    ├── main.tsx                # Entry point
    ├── App.tsx                 # Hash router, global state, localStorage sync, modals
    ├── index.css               # :root tokens, keyframes, receipt mask, cqw, scrollbars
    ├── types.ts                # All domain TypeScript interfaces & unions
    ├── assets/                 # 133 extracted images (zero re-encoding)
    │   ├── clubs/              # Home-kit club photos (IMGS)
    │   ├── kits/               # Away/new-drop kit photos (AIMGS)
    │   ├── hero/               # Transparent WebP hero jerseys (mb, lh, la)
    │   └── ph/                 # Placeholder photos (PH)
    ├── data/
    │   ├── assets.ts           # Static ES imports for HIMG, PH, IMGS, AIMGS
    │   └── catalog.ts          # CLUBS, LIGHT, LEAGUES, KNOWN, ALIAS, PLACES, STATES, KITS, CRED, LOGOP
    ├── hooks/
    │   └── useHashRoute.ts     # Hash routing hook (#catalog, #p<id>, #pre-<club>, #cart, #saved, #admin, #supplier)
    ├── lib/
    │   ├── cardImg.ts          # HTML5 Canvas delivery card PNG generator
    │   ├── delivery.ts         # Haversine distance, zones, terminal lookup, delivery fees
    │   ├── effects.ts          # Ripple, fly-to-cart dot, bump, and shake helpers
    │   ├── format.ts           # Currency (₦), size availability, pre-order & stock helpers
    │   ├── kits.ts             # Club/away lettering lookup and inline style builder
    │   ├── pricing.ts          # Customization fees, line prices, WhatsApp line formatting
    │   ├── search.ts           # Normalized fuzzy search, Levenshtein distance, highlights
    │   └── storage.ts          # localStorage keys (zoid3, zoidc, zoidw), migrations, BI/SV adopt
    ├── components/
    │   ├── Dropdown.tsx        # Keyboard-accessible custom dropdown
    │   ├── EmptyState.tsx      # Shared empty state view
    │   ├── Footer.tsx          # 4-column footer with league & WhatsApp links
    │   ├── Header.tsx          # Sticky header with logo, search, saved & cart badges
    │   ├── HeroCarousel.tsx    # 5-slide auto-advancing carousel with bottom controls
    │   ├── Icons.tsx           # Inline SVG icon set and Zoid logo mark (LOGOP)
    │   ├── Modal.tsx           # Backdrop modal with Escape close and focus return
    │   ├── Pic.tsx             # Container-query jersey image / OOS / placeholder component
    │   ├── ProductCard.tsx     # Catalog/saved/rail card with pre-order tag & wishlist heart
    │   ├── ProductRail.tsx     # Horizontally scrollable product rail with arrows
    │   ├── QuickViewModal.tsx  # Quick-add size picker modal
    │   ├── SearchModal.tsx     # Live search modal with in-stock & pre-order groups
    │   ├── Toast.tsx           # Bottom status toast notification
    │   └── TrustBadges.tsx     # Delivery, ordering, and transfer badges
    └── pages/
        ├── AdminPage.tsx       # Orders, Updates, Products (+ Add/Edit), Stock, Settings
        ├── CartPage.tsx        # Multi-step checkout, receipt, delivery card, WhatsApp flow
        ├── CatalogPage.tsx     # Hero carousel, search/league filter bar, season-grouped grids
        ├── LoginPage.tsx       # Shared Administrator & Supply Chain login
        ├── ProductPage.tsx     # Slideshow, live back print, customization, qty, floating jump button
        ├── SavedPage.tsx       # Saved jerseys wishlist
        └── SupplierPage.tsx    # Supplier stock updates, new jersey submissions, history
```

## Storage Keys (Preserved 1:1)

- `zoid3`: Database (`p` products, `o` orders, `s` settings, `u` supplier stock updates)
- `zoidc`: Cart line items
- `zoidw`: Wishlist product IDs

## Source-of-Truth Notes

- Built strictly from `Zoid final .html` (not `Zoid final 2 .html`).
- `pickLocal` starts at `1500` in the base defaults and is immediately migrated to `5000` by the source's `if (!db.s.v5)` migration (matching the HTML's runtime behavior).
- Duplicate keys in the source `KITS` object (`paris saint germain`, `borussia dortmund`, `bayern munich`, `inter miami`) were deduplicated to their last-wins values so TypeScript compiles cleanly with identical runtime output.
- The `shop()` function present in the source script is never routed to by `route()`, so it was not mounted as a page.

## Backend (WhatsApp → Paystack)

The `backend/` folder contains a small Node/Express service (no database) that
connects the “Continue to WhatsApp” checkout flow to Paystack: it auto-replies
“Processing order now…”, parses the pre-filled order message, sends a Paystack
checkout link, and confirms payment back on WhatsApp via webhook. See
[`backend/README.md`](backend/README.md) for setup (Meta Cloud API + Paystack
keys) — no frontend changes were required.
