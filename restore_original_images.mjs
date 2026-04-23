/**
 * restore_original_images.mjs
 *
 * Restores every product's images to exactly what was in the original
 * ferly_all_products_api.json scrape — undoing the cross-SKU enrichment.
 *
 * Strategy:
 * 1. Build a map of slug -> original images from the API JSON
 * 2. For each product in the DB, look up its slug in the map
 * 3. If the API has images for it, restore to those (deduped, full-size only)
 * 4. If the API has NO entry for that slug, keep the DB images as-is
 *    (those were products added separately and never enriched incorrectly)
 */

import mysql from 'mysql2/promise';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const conn = await mysql.createConnection(process.env.DATABASE_URL);

// ── Load original API data ────────────────────────────────────────────────────
const apiData = JSON.parse(readFileSync('/home/ubuntu/ferly_all_products_api.json', 'utf8'));

// Build slug -> original image URLs (full-size, deduped)
const slugToImages = new Map();
const SIZE_RE = /-\d+x\d+(\.\w+)$/;

for (const product of apiData) {
  const slug = product.slug;
  if (!slug) continue;

  const imgs = product.images || [];
  const seen = new Set();
  const unique = [];

  for (const img of imgs) {
    const src = typeof img === 'object' ? (img.src || '') : img;
    if (!src || src.includes('placeholder')) continue;

    // Get full-size URL by stripping size suffix
    const fullSize = src.replace(SIZE_RE, '$1');
    if (!seen.has(fullSize)) {
      seen.add(fullSize);
      unique.push(fullSize);
    }
  }

  if (unique.length > 0) {
    slugToImages.set(slug, unique);
  }
}

console.log(`API data loaded: ${slugToImages.size} products with images`);

// ── Load all products from DB ─────────────────────────────────────────────────
const [dbProducts] = await conn.execute('SELECT id, name, slug, images FROM products');
console.log(`DB products: ${dbProducts.length}`);

// ── Restore images ────────────────────────────────────────────────────────────
let restored = 0;
let skipped = 0;
let noMatch = 0;

for (const row of dbProducts) {
  const originalImages = slugToImages.get(row.slug);

  if (!originalImages) {
    noMatch++;
    continue; // no API entry for this slug — leave as-is
  }

  const currentImages = JSON.parse(row.images || '[]');

  // Check if already correct (same set of images)
  const currentSet = new Set(currentImages);
  const originalSet = new Set(originalImages);
  const alreadyCorrect =
    currentImages.length === originalImages.length &&
    originalImages.every(u => currentSet.has(u));

  if (alreadyCorrect) {
    skipped++;
    continue;
  }

  // Restore to original
  await conn.execute('UPDATE products SET images = ? WHERE id = ?', [
    JSON.stringify(originalImages),
    row.id,
  ]);
  restored++;

  if (restored <= 10 || restored % 100 === 0) {
    console.log(`  Restored: ${row.name} (${row.slug})`);
    console.log(`    Was: ${currentImages.length} images → Now: ${originalImages.length} images`);
  }
}

console.log(`\nDone!`);
console.log(`  Restored: ${restored} products`);
console.log(`  Already correct: ${skipped} products`);
console.log(`  No API match (left as-is): ${noMatch} products`);

// ── Final distribution ────────────────────────────────────────────────────────
const [after] = await conn.execute('SELECT JSON_LENGTH(images) as cnt FROM products');
const dist = { 0: 0, 1: 0, 2: 0, three: 0 };
for (const r of after) {
  const n = r.cnt || 0;
  if (n === 0) dist[0]++;
  else if (n === 1) dist[1]++;
  else if (n === 2) dist[2]++;
  else dist.three++;
}
console.log('\nImage distribution after restore:');
console.log('  0 images:', dist[0]);
console.log('  1 image: ', dist[1]);
console.log('  2 images:', dist[2]);
console.log('  3+ images:', dist.three);

await conn.end();
