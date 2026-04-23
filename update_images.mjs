import mysql2 from 'mysql2/promise';
import fs from 'fs';

const conn = await mysql2.createConnection(process.env.DATABASE_URL);

// Load the parallel processing results
const results = JSON.parse(fs.readFileSync('/home/ubuntu/scrape_product_galleries.json', 'utf8'));

let totalUpdated = 0;
let totalImages = 0;
let failed = 0;
const allProducts = [];

for (const result of results.results) {
  if (result.error || !result.output?.batch_results) {
    failed++;
    continue;
  }
  
  let batchData;
  try {
    // batch_results might be a string or already parsed
    const raw = result.output.batch_results;
    batchData = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (e) {
    console.error('Failed to parse batch result:', e.message);
    failed++;
    continue;
  }
  
  if (!Array.isArray(batchData)) {
    console.error('batch_results is not an array:', typeof batchData);
    failed++;
    continue;
  }
  
  for (const item of batchData) {
    if (!item.id || !Array.isArray(item.images)) continue;
    allProducts.push(item);
  }
}

console.log(`Parsed ${allProducts.length} products from ${results.results.length - failed} successful batches`);
console.log(`Failed batches: ${failed}`);

// Show image count distribution
const dist = {};
for (const p of allProducts) {
  const c = p.images.length;
  dist[c] = (dist[c] || 0) + 1;
}
console.log('Image count distribution:', JSON.stringify(dist));

// Update the database
let updated = 0;
for (const product of allProducts) {
  if (product.images.length === 0) continue;
  
  const imagesJson = JSON.stringify(product.images);
  await conn.execute(
    'UPDATE products SET images = ? WHERE id = ?',
    [imagesJson, product.id]
  );
  updated++;
  totalImages += product.images.length;
}

console.log(`Updated ${updated} products with images`);
console.log(`Total images stored: ${totalImages}`);
console.log(`Average images per updated product: ${(totalImages / updated).toFixed(1)}`);

await conn.end();
