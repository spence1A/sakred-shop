import mysql from 'mysql2/promise';

const conn = await mysql.createConnection(process.env.DATABASE_URL);

// Get all unique image filenames grouped by SKU prefix
const [rows] = await conn.execute('SELECT images FROM products WHERE images LIKE "%ferlyliving%" AND images != "[]"');

const skuMap = {};
for (const r of rows) {
  const imgs = JSON.parse(r.images);
  for (const url of imgs) {
    const fn = url.split('/').pop().replace('.jpg','');
    // Extract SKU prefix (e.g. FL26TS006 from FL26TS006-2-1)
    const match = fn.match(/^(FL\d{2}[A-Z]+\d+)/);
    if (match) {
      const sku = match[1];
      if (!skuMap[sku]) skuMap[sku] = new Set();
      skuMap[sku].add(fn);
    }
  }
}

// Show SKUs with many variants
const sorted = Object.entries(skuMap).sort((a,b) => b[1].size - a[1].size).slice(0, 15);
for (const [sku, fns] of sorted) {
  console.log(sku, ':', [...fns].sort().join(', '));
}

// Also check: products with 1 image and what their SKU pattern looks like
console.log('\n--- Products with 1 image ---');
const [oneImg] = await conn.execute('SELECT name, slug, images FROM products WHERE JSON_LENGTH(images) = 1 LIMIT 10');
for (const r of oneImg) {
  const imgs = JSON.parse(r.images);
  const fn = imgs[0].split('/').pop();
  // Check if there are other products with the same SKU prefix
  const match = fn.match(/^(FL\d{2}[A-Z]+\d+)/);
  if (match) {
    const sku = match[1];
    const allForSku = skuMap[sku] ? [...skuMap[sku]].sort() : [];
    console.log(r.name, '| has:', fn, '| all known for', sku + ':', allForSku.join(', '));
  }
}

await conn.end();
