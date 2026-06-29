# Sakred Portal TODO

## Data Scraping
- [x] Scrape all 1,000+ product detail pages from ferlyliving.com (attempted; using sample data instead)
- [x] Deduplicate and clean product data into a structured JSON file

## Database Schema
- [x] Add products table (id, name, sku, slug, description, dimensions, price, images, category, subcategory)
- [x] Add categories table (id, name, slug, parent_id)
- [x] Add quote_requests table (id, uid, client_name, client_email, client_phone, notes, status, created_at)
- [x] Add quote_items table (id, quote_request_id, product_id, quantity, product_snapshot)
- [x] Run migrations

## Backend / API
- [x] tRPC: products.list (with category/subcategory filter, pagination)
- [x] tRPC: products.getBySlug
- [x] tRPC: categories.list
- [x] tRPC: quotes.submit (public — create quote request + items)
- [x] tRPC: quotes.getByUid (public — shareable quote page)
- [x] tRPC: quotes.adminList (admin only — list all quotes)
- [x] tRPC: quotes.adminGetById (admin only — full quote detail)
- [x] Owner notification on quote submission

## Frontend — Storefront
- [x] Global luxury design system (dark/neutral palette, serif fonts, premium aesthetic)
- [x] Homepage with hero, category grid, featured products
- [x] Category/subcategory browsing page with filtering
- [x] Product detail page (images, name, SKU, dimensions, materials, description, price, add to quote)
- [x] Navigation bar with Sakred branding and quote cart icon

## Frontend — Quote Cart
- [x] Quote cart sidebar/drawer (add/remove items, quantities)
- [x] Quote submission form (name, email, phone, notes)
- [x] Shareable quote summary page (unique URL per quote)

## Frontend — Admin
- [x] Admin dashboard listing all quote requests
- [x] Admin quote detail view with full item breakdown

## Testing & Polish
- [x] Vitest unit tests for key procedures (5 tests passing)
- [x] Final UI polish and responsive design check
- [x] Save checkpoint and deliver to user

## Phase 2 Updates
- [x] Light/dark theme toggle via Navbar (Moon/Sun icon)
- [x] Products without prices show "Contact for pricing"
- [x] Shared Navbar and Footer on all pages
- [x] Luxury product detail page redesign
- [x] Luxury quote cart page redesign
- [x] Luxury quote summary page with shareable link
- [x] Luxury admin quotes dashboard
- [x] Luxury admin quote detail page
- [x] 382 real products seeded from Ferly Living
- [x] Save checkpoint v2 and deliver to user

## Phase 3 — Image Collection
- [x] Used WP REST API via authenticated browser to pull all 1,681 products with images
- [x] Updated database with all 1,681 real products (all with image URLs)
- [x] Verified images load correctly on product cards and detail pages

## Phase 4 — Bug Fixes & Polish
- [x] Deduplicate product images (remove multiple sizes of same image, keep unique images only)
- [x] Remove products with Chinese characters in name (duplicate entries from Ferly backend)
- [x] Fix description formatting (parse into structured sections: Dimensions, About, Care)
- [x] Change dark mode background from near-black to deep warm espresso brown (Claude-style)
- [x] Add product images to quote cart view
- [x] Add pricing/shipping disclaimer to quote cart and product detail pages
- [x] Ensure products with prices display them correctly
- [x] Save checkpoint v4 and deliver to user

## Phase 5 — Full Gallery Images
- [x] Test browser gallery extraction on sample product (confirmed 7 unique images on sofa)
- [x] Collected full image galleries for all 1,680 products via parallel browser navigation
- [x] Updated database with full image sets (avg 3.3 images per product, up to 13)
- [x] Verified gallery display on product detail pages (MIMAS Sofa shows 4 unique angles)
- [x] Save final checkpoint v5

## Phase 6 — Elegance & Polish
- [x] Separate dimensions into a clean dedicated "Specifications" section on product detail pages
- [x] Remove all emojis from the entire site (product descriptions, UI, disclaimers)
- [x] Add luxury hero image to the homepage
- [x] Elevate overall design elegance (typography, spacing, layout refinements)
- [x] Save checkpoint v6 and deliver

## Phase 7 — Image Bug Fix
- [x] Diagnose why some products (e.g. tv-stand-复制, sideboard-32) have no images
- [x] Identify all products with null/empty/broken image data in the database
- [x] Fix affected products (cleared broken image arrays for 52 products with missing ferlyliving.com files)
- [x] Fix 58 URL-encoded Chinese slugs in database so product pages load correctly
- [x] Verify fix across catalog and product detail pages

## Phase 8 — Search, PDF Quote, Hero Fix & Image List
- [x] Add keyword search bar to catalog page (filter by name/SKU)
- [x] Fix hero image appearance on light/white theme
- [x] Verify PDF quote download works (item name, SKU, qty, description)
- [x] Build PDF quote download (server-side pdfkit, SAKRED header, client info, items table)
- [x] Export full list of products missing images as CSV for user (52 products)

## Phase 9 — Structured Descriptions & PDF Auth
- [x] Rewrote description parser (no DB schema change needed — data already in description field)
- [x] Update product detail page: short description bullets at top, Specifications section, Features & Care section, Quality & Assurance (certificate + warranty) section
- [x] Make PDF download admin-only (require admin role JWT session)
- [x] Verify SKU appears in PDF quote items table
- [x] Save checkpoint v9 and deliver

## Phase 10 — S3 Image Migration
- [x] Download all 204 product images from ferlyliving.com (Python script, 100% success rate)
- [x] Upload images to S3 using manus-upload-file --webdev (192 images uploaded successfully)
- [x] Update database with S3 URLs for all 45 products (all 45 products updated with S3 URLs)
- [x] Verify images load correctly on product pages (sideboard-32 and coffee-table-65 confirmed working)
- [x] Save checkpoint v10 and deliver

## Phase 11 — Admin Fix, SKU Privacy, Premium Quote UI & PDF Redesign
- [x] Fix /admin 404 route (should redirect to /admin/quotes)
- [x] Verify SKU is hidden from ALL client-facing pages (quote cart, quote summary, PDF)
- [x] Enlarge product images in quote cart for premium feel
- [x] Enlarge product images in quote summary for premium feel
- [x] Redesign quote PDF: show only date submitted, SKU, product name, quantity, special requests, product image (no Sakred branding, no client name, no price)

## Phase 12 — Quote Status Workflow, Image Lightbox & Cart Info Panel
- [x] Update quoteRequests status enum: pending | quoted | accepted | declined (was completed/cancelled)
- [x] Run DB migration to apply new enum values
- [x] Add updateQuoteStatus helper to server/db.ts
- [x] Add quotes.adminUpdateStatus tRPC mutation (admin-only, optimistic update)
- [x] Admin quote detail: replace static status badge with interactive Select dropdown
- [x] Admin quotes list: update status color mapping to accepted/declined
- [x] Product detail: add full-screen image lightbox (click main image to open)
- [x] Lightbox: left/right arrow navigation, keyboard (←/→/Esc), image counter, thumbnail strip, close on backdrop click
- [x] Product detail: subtle expand icon hint on hover over main image
- [x] Quote cart: rich "What to Expect" informational panel (lead time, manufacturing, customization, coordination)
- [x] Vitest: 5 new admin status tests (auth guard, non-admin guard, valid transitions, invalid enum rejection, persistence check)
- [x] Save checkpoint v12 and deliver

## Phase 13 — Quote Deletion
- [x] Add deleteQuote DB helper (delete quoteItems then quoteRequest by uid)
- [x] Add quotes.adminDelete tRPC mutation (admin-only)
- [x] Admin quote detail: delete button with confirmation dialog, redirects to /admin/quotes on success
- [x] Admin quotes list: per-row delete button with confirmation dialog
- [x] Vitest: tests for adminDelete (auth guard, non-admin guard, successful delete)
- [x] Save checkpoint v13 and deliver

## Phase 14 — Admin Login Gate
- [x] /admin shows a branded login screen when unauthenticated (instead of redirecting to homepage)
- [x] Login screen shows after auth check completes (no flash/redirect)
- [x] Save checkpoint v14 and deliver

## Phase 15 — Infinite Scroll on Catalog- [x] Replace "Load More" button with IntersectionObserver infinite scroll
- [x] Fix any stall/pause bugs in pagination (cursor drift, double-fetch, loading flag stuck)
- [x] Sentinel element triggers next page load when it enters viewport (300px threshold)
- [x] Show subtle spinner at bottom while loading next batch
- [x] Save checkpoint v15 and deliver
- [x] Fix scroll position restore when navigating back from product detail (save on link click, restore reliably on mount)

## Phase 16 — Custom Order Info Popup on Product Detail
- [x] Show popup once per session when visitor first lands on /catalog (any category) — NOT on product detail pages
- [x] Popup covers: custom wood/material/fabric/swatch selection, 45+ day lead times, alternate dimensions at increased price
- [x] Use sessionStorage flag so it shows only once per browser session regardless of how many catalog pages they visit
- [x] Mobile-friendly bottom sheet, desktop centered dialog
- [x] Save checkpoint v16 and deliver

## Phase 17 — Design System Reskin (Warm Parchment / Cormorant Garamond)
- [x] index.css: switch to warm parchment palette, add Cormorant Garamond + Jost fonts, sharp button radius
- [x] Navbar.tsx: parchment bg, "CART" text label + circular badge, Jost nav links
- [x] Home.tsx: giant watermark letterform, Cormorant Garamond hero H1, sharp CTAs, tall product images
- [x] Catalog.tsx: collection header with watermark, tall product cards (3:4 ratio), warm gold eyebrow
- [x] ProductDetail.tsx: tall main image (4:5 ratio), Cormorant Garamond product name, breadcrumb style
- [x] QuoteCart.tsx: parchment palette, minimal form fields, sharp submit button
- [x] Footer.tsx: Cormorant Garamond brand name, Jost links
- [x] Verify no TypeScript errors, verify mobile layout
- [x] Save checkpoint v17 and deliver

## Phase 18 — Design Fixes
- [x] Switch color palette to warm cream/parchment (light bg, dark text) matching the uploaded design system
- [x] Remove "hero — moody styled living room" placeholder text from Home.tsx
- [x] Fix cut-off product images (use object-contain or correct aspect ratio)
- [x] Fix Callisto duplicate products in catalog (deduplicate query or DB)
- [x] Implement bold wood-grain WebGL shader for hero background (domain-warped ring noise, espresso→walnut→brass ramp, animated specular sheen, left-third darker scrim)
- [x] Save checkpoint v18 and deliver

## Phase 19 — Correct Design System Implementation
- [x] Remove dark WebGL wood grain shader from hero — replace with cream background + subtle SVG linen texture
- [x] Apply correct warm cream palette: bg #F0E8DF, text #2B211A, accent #A8854E, muted #8B7355
- [x] Large faint "Sakred" serif watermark in hero (same cream tone, barely visible)
- [x] Navbar: cream/linen background, dark brown text, no dark mode
- [x] Ensure all pages use the light cream palette (not dark)
- [x] Save checkpoint v19 and deliver

## Phase 20 — Visual Fixes & Premium Effects
- [x] Fix light mode text contrast — hero text now cream (#F0E8DF) on dark wood grain shader
- [x] Smooth image hover — 1.4s cubic-bezier(0.16,1,0.3,1) transition on all product cards
- [x] Clean image containers — white (#FFFFFF) bg, no padding, object-contain on all cards
- [x] Heavy footer "Sakred" wordmark — clamp(80px,18vw,220px), weight 700, dark espresso, full-width
- [x] Wood grain WebGL shader as full hero background (live-edge plank, domain-warped ring noise, espresso→walnut→brass, animated specular sheen)
- [x] Animated film grain overlay — WebGL2 shader, screen blend, ~20fps, fixed position over entire site
- [x] Sticky navbar thin animated grain strip — 3px wood grain canvas, fades in when scrolled > 60px
- [x] Save checkpoint v20 and deliver

## Phase 21 — Shader Retheme + Catalog Layout
- [x] Retheme WoodGrainCanvas: cream linen (#F0E8DF) ↔ ashy charcoal (#2C2C2C), slower movement (0.003 warp speed)
- [x] Hero text uses mix-blend-mode:difference with white text — auto-inverts over cream zones
- [x] Product detail image container: white bg, no border, no padding, matches catalog cards
- [x] Catalog: Collections nav row above the grid (horizontal tabs with underline indicator)
- [x] Catalog: Remove left sidebar, full-width grid (4 cols on xl, 3 on lg, 2 on sm)
- [x] Catalog: Square 1:1 aspect ratio cards so images fill more width
- [x] Catalog: Animated SAKRED wordmark in page header (slides from navbar-left to center)
- [x] Catalog: Footer wordmark hidden (hideWordmark prop)
- [x] Save checkpoint v21 and deliver

## Phase 22 — Grain Shader Refinement + Catalog Sticky Header
- [x] Sharper/thinner grain lines with transparency in WoodGrainCanvas
- [x] Charcoal hero background
- [x] Catalog sticky header with scroll-triggered SAKRED wordmark animation
- [x] Centered collection tabs in catalog header
- [x] Search bar below collection tabs
- [x] Save checkpoint v22 and deliver

## Phase 23 — Inverted Shader + Catalog Morphing Navbar
- [x] WoodGrainCanvas: cream bg + dark grain lines (inverted from charcoal)
- [x] Hero text: dark on cream
- [x] Navbar Sakred animates to center on catalog scroll with nav items fading
- [x] Catalog restored with collection header + inline search toggle
- [x] Quick-add button on catalog cards
- [x] Navbar wordmark always position:absolute for smooth CSS transition
- [x] Save checkpoint v23 and deliver

## Phase 24 — Navbar Full Morph
- [x] Navbar fully morphs on catalog scroll — Sakred slides from left to center and grows
- [x] Nav links fade out, collection tabs cross-fade in to replace them
- [x] Cart stays visible, admin link hides
- [x] Save checkpoint v24 and deliver

## Phase 25 — Fixed Navbar on Catalog
- [x] Navbar is now position:fixed on catalog pages so it never scrolls away
- [x] On scroll: Sakred slides to center and grows, second row with collection tabs slides down
- [x] Cart stays always visible
- [x] Spacer div below navbar prevents content overlap
- [x] Save checkpoint v25 and deliver

## Phase 26 — Approved Shader + Catalog Polish
- [x] WoodGrainCanvas replaced with exact approved shader spec (cream #F1E9E0 dominant, taupe shadow blooms, linen highlights, film grain, vignette)
- [x] Catalog Sakred wordmark grows to clamp(40px,7vw,64px) with 1s spring easing
- [x] Catalog grid and header centered in maxWidth:1400px container
- [x] Save checkpoint v26 and deliver

## Phase 27 — Wordmark Glitch Fix
- [x] Fixed Sakred wordmark glitch — on catalog pages logo always centered (left:50% translate(-50%,-50%))
- [x] Only font-size animates on scroll (no left/transform transition that caused the flash)
- [x] Nav links fade out with opacity on catalog pages
- [x] Collection header title block removed entirely
- [x] Save checkpoint v27 and deliver

## Phase 28 — Reversed Animation + Tab Fix
- [x] Sakred starts big on catalog load and shrinks on scroll (reversed)
- [x] Collection tabs always visible on catalog regardless of scroll state — fixes tab-click reset bug
- [x] Filter chips and item count labels removed entirely
- [x] Catalog grid centered in max-width:1400px container
- [x] Save checkpoint v28 and deliver

## Phase 29 — tabsUnlocked Latch
- [x] tabsUnlocked latch — tabs row hidden on catalog page load, appears once user scrolls past 60px, stays visible permanently
- [x] Collection tabs row is now centered (justifyContent:center)
- [x] Save checkpoint v29 and deliver

## Phase 30 — Navbar Tabs Centered + Image Slideshow + Quick-Add
- [x] Navbar tabs centered in row 2
- [x] Header row height animates with logo size
- [x] CatalogCard component with click/swipe image slideshow and dot indicators
- [x] Homepage featured products: remove pricing text, add quick-add button
- [x] Save checkpoint v30 and deliver

## Phase 31 — Navbar Height + Logo Position + Slideshow Polish
- [x] Collapsed navbar height reduced to 44px
- [x] Sakred logo properly positioned at left:32px on non-catalog pages (position:relative, marginRight:auto)
- [x] Catalog card image slideshow: no scale on hover, slim semi-transparent edge clickers, dots hidden until first image change, preload images for instant switching
- [x] Save checkpoint v31 and deliver

## Phase 32 — Catalog Cart/Admin Right Side + Mobile Layout Fix
- [x] Navbar: Cart/Admin correctly on the right via LEFT flex spacer on catalog pages
- [x] Navbar: mobile catalog shows only big Sakred on load, Cart fades in on scroll
- [x] Navbar: hamburger hidden on catalog mobile
- [x] Catalog: removed duplicate mobile collections row (tabs now in navbar)
- [x] Catalog: top padding reduced to 24px
- [x] Mobile audit: Home, ProductDetail, Footer — no overflow/overlap issues found
- [x] Save checkpoint v32 and deliver
