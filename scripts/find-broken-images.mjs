/**
 * Finds products whose image URLs return 404.
 * Uses Node's https module with browser-like headers.
 * Outputs a list of product IDs with broken images.
 */
import mysql from 'mysql2/promise';
import https from 'https';

const DATABASE_URL = process.env.DATABASE_URL;

function checkUrl(url) {
  return new Promise((resolve) => {
    const req = https.request(url, {
      method: 'HEAD',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://ferlyliving.com/',
        'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
      },
      timeout: 10000,
    }, (res) => {
      resolve({ url, status: res.statusCode });
      res.resume();
    });
    req.on('error', () => resolve({ url, status: 0 }));
    req.on('timeout', () => { req.destroy(); resolve({ url, status: 0 }); });
    req.end();
  });
}

const conn = await mysql.createConnection(DATABASE_URL);
const [rows] = await conn.execute(
  "SELECT id, name, slug, images FROM products WHERE images IS NOT NULL AND images != '[]'"
);

// Sample first image from each product - check 50 at a time
const BATCH = 20;
let broken = [];
let checked = 0;

for (let i = 0; i < rows.length; i += BATCH) {
  const batch = rows.slice(i, i + BATCH);
  const checks = [];
  
  for (const row of batch) {
    try {
      const imgs = JSON.parse(row.images);
      if (imgs.length > 0) {
        checks.push({ product: row, url: imgs[0] });
      }
    } catch(e) {}
  }
  
  const results = await Promise.all(checks.map(c => checkUrl(c.url).then(r => ({ ...r, product: c.product }))));
  
  for (const r of results) {
    checked++;
    if (r.status === 404 || r.status === 0) {
      broken.push({ id: r.product.id, name: r.product.name, slug: r.product.slug, url: r.url, status: r.status });
    }
  }
  
  if ((i / BATCH) % 5 === 0) {
    process.stdout.write(`\rChecked ${checked}/${rows.length} products, ${broken.length} broken...`);
  }
}

console.log(`\n\nChecked ${checked} products`);
console.log(`Broken: ${broken.length}`);
console.log('\nBroken products:');
for (const b of broken.slice(0, 20)) {
  console.log(`  ID ${b.id}: ${b.name} (${b.slug}) — ${b.status} — ${b.url}`);
}

await conn.end();
