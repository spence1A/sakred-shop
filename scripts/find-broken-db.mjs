/**
 * Identifies products with broken image URLs by testing each unique image URL
 * from the database. A URL is "broken" if it returns a 404 page from ferlyliving.com.
 * We check by looking at the Content-Type header — real images return image/jpeg,
 * broken ones return text/html (the 404 page).
 */
import { createConnection } from 'mysql2/promise';

const conn = await createConnection(process.env.DATABASE_URL);

// Get all products with 2026/03 images (the potentially broken ones)
const [rows] = await conn.execute(
  "SELECT id, name, slug, images FROM products WHERE images LIKE '%/2026/03/%'"
);

console.log(`Checking ${rows.length} products with 2026/03 images...`);

const brokenProductIds = [];

for (const product of rows) {
  const images = JSON.parse(product.images || '[]');
  if (images.length === 0) continue;
  
  // Test the first image URL
  const url = images[0];
  try {
    const resp = await fetch(url, {
      method: 'HEAD',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Referer': 'https://ferlyliving.com/',
      },
      signal: AbortSignal.timeout(8000),
    });
    
    const ct = resp.headers.get('content-type') || '';
    const isImage = ct.startsWith('image/');
    
    if (!isImage) {
      console.log(`BROKEN [${resp.status}] ${product.id} ${product.name} -> ${url.substring(50)}`);
      brokenProductIds.push(product.id);
    } else {
      // console.log(`OK [${resp.status}] ${product.id} ${product.name}`);
    }
  } catch (e) {
    console.log(`ERROR ${product.id} ${product.name}: ${e.message}`);
    brokenProductIds.push(product.id);
  }
}

console.log(`\nFound ${brokenProductIds.length} products with broken images`);
console.log('IDs:', brokenProductIds.join(', '));

if (brokenProductIds.length > 0) {
  console.log('\nClearing images for broken products...');
  for (const id of brokenProductIds) {
    await conn.execute('UPDATE products SET images = ? WHERE id = ?', ['[]', id]);
  }
  console.log('Done!');
}

await conn.end();
