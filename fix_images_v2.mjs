import { createConnection } from 'mysql2/promise';

const conn = await createConnection(process.env.DATABASE_URL);

const [allProducts] = await conn.execute('SELECT id, images FROM products');
console.log(`Processing ${allProducts.length} products...`);

let updated = 0;
for (const product of allProducts) {
  if (!product.images) continue;
  try {
    const images = JSON.parse(product.images);
    if (images.length <= 1) continue;

    // Remove ALL sized variants (e.g. -1024x1024.jpg, -300x300.jpg, -150x150.jpg, -768x768.jpg)
    // Keep only original full-size images (no -NNNxNNN suffix before extension)
    const originals = images.filter(url => !/-\d+x\d+\.[a-z]+$/.test(url));
    
    // If we have originals, use those; otherwise fall back to keeping first image only
    const unique = originals.length > 0 ? originals.slice(0, 5) : [images[0]];
    
    const newJson = JSON.stringify(unique);
    if (newJson !== product.images) {
      await conn.execute('UPDATE products SET images = ? WHERE id = ?', [newJson, product.id]);
      updated++;
    }
  } catch (e) {
    // skip
  }
}

console.log(`Updated ${updated} products`);

// Sample check
const [sample] = await conn.execute('SELECT name, images FROM products LIMIT 5');
for (const p of sample) {
  const imgs = JSON.parse(p.images || '[]');
  console.log(`\n${p.name}: ${imgs.length} images`);
  imgs.forEach(u => console.log('  ', u.substring(0, 90)));
}

// Stats
const [stats] = await conn.execute(`
  SELECT 
    SUM(CASE WHEN JSON_LENGTH(images) = 1 THEN 1 ELSE 0 END) as one_img,
    SUM(CASE WHEN JSON_LENGTH(images) = 2 THEN 1 ELSE 0 END) as two_img,
    SUM(CASE WHEN JSON_LENGTH(images) = 3 THEN 1 ELSE 0 END) as three_img,
    SUM(CASE WHEN JSON_LENGTH(images) >= 4 THEN 1 ELSE 0 END) as four_plus_img,
    SUM(CASE WHEN images IS NULL OR images = '[]' THEN 1 ELSE 0 END) as no_img
  FROM products
`);
console.log('\nImage distribution:', stats[0]);

await conn.end();
console.log('Done!');
