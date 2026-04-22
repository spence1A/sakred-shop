import { createConnection } from 'mysql2/promise';

const conn = await createConnection(process.env.DATABASE_URL);

// Step 1: Remove products with Chinese/non-ASCII characters in name
const [chineseProducts] = await conn.execute(
  "SELECT id, name FROM products WHERE name REGEXP '[\\\\x{4e00}-\\\\x{9fff}\\\\x{3000}-\\\\x{303f}\\\\x{ff00}-\\\\x{ffef}]'"
);
console.log(`Found ${chineseProducts.length} products with Chinese characters`);

// Use a simpler approach - check for non-Latin characters
const [allProducts] = await conn.execute('SELECT id, name, images FROM products');
console.log(`Total products: ${allProducts.length}`);

const toDelete = [];
const toUpdate = [];

for (const product of allProducts) {
  // Check for Chinese/non-ASCII characters in name
  if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(product.name)) {
    toDelete.push(product.id);
    continue;
  }

  // Deduplicate images - keep only unique base images (not different sizes of same image)
  if (product.images) {
    try {
      const images = JSON.parse(product.images);
      if (images.length > 1) {
        // Remove size variants - keep only images that don't end in -NNNxNNN.jpg
        // Strategy: group by base filename (strip size suffix like -1024x1024, -300x300, etc.)
        const seen = new Set();
        const unique = [];
        for (const url of images) {
          // Get base URL by removing size suffixes like -1024x1024, -300x300, -150x150, -768x768
          const base = url.replace(/-\d+x\d+(\.[a-z]+)$/, '$1');
          if (!seen.has(base)) {
            seen.add(base);
            // Prefer the original (non-sized) URL if available
            const original = images.find(u => u.replace(/-\d+x\d+(\.[a-z]+)$/, '$1') === base && !/-\d+x\d+\./.test(u));
            unique.push(original || url);
          }
          if (unique.length >= 5) break;
        }
        if (unique.length !== images.length) {
          toUpdate.push({ id: product.id, images: JSON.stringify(unique) });
        }
      }
    } catch (e) {
      // skip
    }
  }
}

console.log(`Products to delete (Chinese chars): ${toDelete.length}`);
console.log(`Products to update (dedup images): ${toUpdate.length}`);

// Delete Chinese products
if (toDelete.length > 0) {
  // Delete in batches of 100
  for (let i = 0; i < toDelete.length; i += 100) {
    const batch = toDelete.slice(i, i + 100);
    const placeholders = batch.map(() => '?').join(',');
    await conn.execute(`DELETE FROM products WHERE id IN (${placeholders})`, batch);
  }
  console.log(`Deleted ${toDelete.length} Chinese-character products`);
}

// Update deduped images
let updated = 0;
for (const { id, images } of toUpdate) {
  await conn.execute('UPDATE products SET images = ? WHERE id = ?', [images, id]);
  updated++;
  if (updated % 100 === 0) console.log(`Updated ${updated}/${toUpdate.length} products...`);
}
console.log(`Updated images for ${updated} products`);

// Final count
const [finalCount] = await conn.execute('SELECT COUNT(*) as cnt FROM products');
console.log(`Final product count: ${finalCount[0].cnt}`);

// Sample check
const [sample] = await conn.execute('SELECT name, images FROM products LIMIT 3');
for (const p of sample) {
  const imgs = JSON.parse(p.images || '[]');
  console.log(`${p.name}: ${imgs.length} images`);
  imgs.forEach(u => console.log('  ', u.substring(0, 80)));
}

await conn.end();
console.log('Done!');
