/**
 * import_scraped_data.mjs
 * Updates all products with scraped images, SKU, short_desc, and description
 * from scraped_images.json (keyed by product ID)
 */

import mysql from 'mysql2/promise';
import { readFileSync } from 'fs';

const SCRAPED_FILE = '/home/ubuntu/upload/scraped_images.json';

const conn = await mysql.createConnection(process.env.DATABASE_URL);

const scraped = JSON.parse(readFileSync(SCRAPED_FILE, 'utf8'));
const entries = Object.entries(scraped); // [[productId, {images, sku, short_desc, description}], ...]

console.log(`Importing data for ${entries.length} products...`);

let updated = 0;
let skipped = 0;
let noImages = 0;

for (const [productId, data] of entries) {
  const images = (data.images || []).filter(Boolean);
  const sku = (data.sku || '').trim();
  const shortDesc = (data.short_desc || '').trim();
  // Clean up description - remove "Contact Us" button text that gets scraped
  let description = (data.description || '').trim();
  description = description.replace(/\nContact Us\n?/gi, '').trim();
  const shortDesc_clean = shortDesc.replace(/\nContact Us\n?/gi, '').trim();

  if (images.length === 0) {
    noImages++;
  }

  const imagesJson = JSON.stringify(images);

  const [result] = await conn.execute(
    `UPDATE products SET 
      images = ?,
      sku = CASE WHEN ? != '' THEN ? ELSE sku END,
      short_desc = CASE WHEN ? != '' THEN ? ELSE short_desc END,
      description = CASE WHEN ? != '' THEN ? ELSE description END,
      updatedAt = NOW()
    WHERE id = ?`,
    [
      imagesJson,
      sku, sku,
      shortDesc_clean, shortDesc_clean,
      description, description,
      parseInt(productId)
    ]
  );

  if (result.affectedRows > 0) {
    updated++;
  } else {
    skipped++;
  }
}

await conn.end();

console.log(`\nDone!`);
console.log(`  Updated: ${updated} products`);
console.log(`  Skipped (no matching ID): ${skipped}`);
console.log(`  Products with 0 images: ${noImages}`);
