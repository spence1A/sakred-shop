import mysql from 'mysql2/promise';

const url = process.env.DATABASE_URL.split('?')[0];
const conn = await mysql.createConnection({ uri: url, ssl: { rejectUnauthorized: false } });

// Strip all HTML tags and decode basic HTML entities
function stripHtml(str) {
  if (!str) return str;
  return str
    .replace(/<[^>]*>/g, ' ')           // remove all HTML tags
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/\s{2,}/g, ' ')            // collapse multiple spaces
    .trim();
}

// Get all new products (id >= 90001)
const [rows] = await conn.execute(
  'SELECT id, name, sku, description, short_desc, dimensions FROM products WHERE id >= 90001'
);

console.log(`Cleaning HTML from ${rows.length} new products...\n`);

let fixed = 0;
for (const r of rows) {
  const cleanDesc = stripHtml(r.description);
  const cleanShort = stripHtml(r.short_desc);
  const cleanDims = stripHtml(r.dimensions);

  const changed = cleanDesc !== r.description || cleanShort !== r.short_desc || cleanDims !== r.dimensions;
  if (!changed) continue;

  await conn.execute(
    'UPDATE products SET description = ?, short_desc = ?, dimensions = ?, updatedAt = NOW() WHERE id = ?',
    [
      cleanDesc ? cleanDesc.substring(0, 5000) : null,
      cleanShort ? cleanShort.substring(0, 2000) : null,
      cleanDims ? cleanDims.substring(0, 499) : null,
      r.id
    ]
  );
  console.log(`  Fixed: ${r.name} (${r.sku})`);
  fixed++;
}

await conn.end();
console.log(`\nDone. Cleaned ${fixed} products.`);
