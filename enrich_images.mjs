/**
 * enrich_images.mjs
 *
 * For every product that has fewer than 3 images, look up all other image URLs
 * in the database that share the same FL-SKU prefix (e.g. FL26TS005).
 * Then assign those sibling images to the product, sorted by filename,
 * keeping the product's own image first.
 *
 * This uses only data already in the database — no network requests needed.
 */

import mysql from 'mysql2/promise';

const conn = await mysql.createConnection(process.env.DATABASE_URL);

// ── Step 1: collect every image URL in the database, keyed by SKU prefix ──────
console.log('Loading all product images from database...');
const [allRows] = await conn.execute('SELECT id, name, images FROM products');

// skuImages: Map<skuPrefix, Set<fullUrl>>
const skuImages = new Map();
// productData: Map<id, { name, images: string[] }>
const productData = new Map();

const SKU_RE = /\/(FL\d{2}[A-Z]+\d+)/;

for (const row of allRows) {
  let imgs = [];
  try { imgs = JSON.parse(row.images || '[]'); } catch {}
  productData.set(row.id, { name: row.name, images: imgs });

  for (const url of imgs) {
    const m = url.match(SKU_RE);
    if (!m) continue;
    const prefix = m[1];
    if (!skuImages.has(prefix)) skuImages.set(prefix, new Set());
    skuImages.get(prefix).add(url);
  }
}

console.log(`Loaded ${allRows.length} products, ${skuImages.size} unique SKU prefixes`);

// ── Step 2: for products with < 3 images, enrich from sibling SKU pool ─────────
let enriched = 0;
let skipped = 0;
const updates = [];

for (const [id, { name, images }] of productData) {
  if (images.length >= 3) { skipped++; continue; }

  // Find which SKU prefixes appear in this product's existing images
  const prefixes = new Set();
  for (const url of images) {
    const m = url.match(SKU_RE);
    if (m) prefixes.add(m[1]);
  }

  if (prefixes.size === 0) continue; // no SKU to look up

  // Gather all sibling images for those prefixes
  const pool = new Set(images); // start with what we have
  for (const prefix of prefixes) {
    const siblings = skuImages.get(prefix) || new Set();
    for (const url of siblings) pool.add(url);
  }

  // Sort: product's own images first, then siblings sorted by filename
  const own = new Set(images);
  const sorted = [
    ...images, // keep original order for own images
    ...[...pool].filter(u => !own.has(u)).sort((a, b) => {
      const fa = a.split('/').pop();
      const fb = b.split('/').pop();
      return fa.localeCompare(fb);
    }),
  ];

  if (sorted.length <= images.length) continue; // nothing new found

  updates.push({ id, name, before: images.length, after: sorted.length, images: sorted });
  enriched++;
}

console.log(`\nProducts to enrich: ${enriched} (${skipped} already have 3+ images)`);

// ── Step 3: apply updates ──────────────────────────────────────────────────────
if (updates.length === 0) {
  console.log('Nothing to update.');
  await conn.end();
  process.exit(0);
}

// Show a preview
console.log('\nSample updates:');
for (const u of updates.slice(0, 10)) {
  console.log(`  ${u.name}: ${u.before} → ${u.after} images`);
}

console.log(`\nApplying ${updates.length} updates...`);
let done = 0;
for (const u of updates) {
  await conn.execute('UPDATE products SET images = ? WHERE id = ?', [
    JSON.stringify(u.images),
    u.id,
  ]);
  done++;
  if (done % 100 === 0) console.log(`  ${done}/${updates.length}...`);
}

console.log(`\nDone! Enriched ${done} products.`);

// ── Step 4: summary stats ──────────────────────────────────────────────────────
const [after] = await conn.execute('SELECT JSON_LENGTH(images) as cnt FROM products');
const dist = { 0: 0, 1: 0, 2: 0, '3+': 0 };
for (const r of after) {
  const n = r.cnt || 0;
  if (n === 0) dist[0]++;
  else if (n === 1) dist[1]++;
  else if (n === 2) dist[2]++;
  else dist['3+']++;
}
console.log('\nImage distribution after enrichment:');
console.log('  0 images:', dist[0]);
console.log('  1 image: ', dist[1]);
console.log('  2 images:', dist[2]);
console.log('  3+ images:', dist['3+']);

await conn.end();
