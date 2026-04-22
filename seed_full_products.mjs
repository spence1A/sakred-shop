import { createConnection } from 'mysql2/promise';
import { readFileSync } from 'fs';

const products = JSON.parse(readFileSync('/home/ubuntu/ferly_all_products_api.json', 'utf-8'));

// Category mapping from Ferly's categories to our 6 main categories
function mapCategory(cats) {
  const catStr = (cats || []).join(' ').toLowerCase();
  if (catStr.includes('outdoor') || catStr.includes('teak') || catStr.includes('garden') || catStr.includes('patio')) return 'outdoor';
  if (catStr.includes('bedroom') || catStr.includes('bed') || catStr.includes('wardrobe') || catStr.includes('dresser') || catStr.includes('nightstand')) return 'bedroom';
  if (catStr.includes('dining') || catStr.includes('kitchen')) return 'dining';
  if (catStr.includes('bath') || catStr.includes('bathroom')) return 'bath';
  if (catStr.includes('office') || catStr.includes('desk') || catStr.includes('study')) return 'home-office';
  if (catStr.includes('living') || catStr.includes('sofa') || catStr.includes('lounge') || catStr.includes('coffee table') || catStr.includes('tv') || catStr.includes('shelf') || catStr.includes('cabinet')) return 'living';
  return 'living'; // default
}

function slugify(str) {
  return str.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

async function main() {
  const conn = await createConnection(process.env.DATABASE_URL);
  
  console.log(`Seeding ${products.length} products...`);

  // Get category IDs
  const [catRows] = await conn.execute('SELECT id, slug FROM categories');
  const catMap = {};
  for (const row of catRows) catMap[row.slug] = row.id;
  console.log('Categories:', catMap);

  // Clear existing products and quote items (to avoid FK issues)
  await conn.execute('DELETE FROM quoteItems');
  await conn.execute('DELETE FROM quoteRequests');
  await conn.execute('DELETE FROM products');
  console.log('Cleared existing products');

  // Reset auto increment
  await conn.execute('ALTER TABLE products AUTO_INCREMENT = 1');

  let inserted = 0;
  let skipped = 0;
  const seenSlugs = new Set();

  for (const p of products) {
    const categorySlug = mapCategory(p.categories);
    const categoryId = catMap[categorySlug];
    if (!categoryId) {
      skipped++;
      continue;
    }

    // Ensure unique slug
    let slug = p.slug || slugify(p.name);
    if (!slug) { skipped++; continue; }
    if (seenSlugs.has(slug)) {
      slug = slug + '-' + p.id;
    }
    seenSlugs.add(slug);

    const name = p.name || 'Unnamed Product';
    const description = p.description || '';
    const images = JSON.stringify(p.images || []);
    const subcategory = (p.categories || []).filter(c => 
      !['New', 'OUTDOOR', 'INDOOR', 'Sale', 'Featured'].includes(c)
    ).join(', ') || null;

    try {
      await conn.execute(
        `INSERT INTO products (name, slug, description, images, categoryId, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
        [name, slug, description, images, categoryId]
      );
      inserted++;
      if (inserted % 100 === 0) console.log(`Inserted ${inserted}/${products.length}...`);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        skipped++;
      } else {
        console.error(`Error inserting ${slug}:`, err.message);
        skipped++;
      }
    }
  }

  console.log(`\nDone! Inserted: ${inserted}, Skipped: ${skipped}`);
  
  // Verify
  const [countRows] = await conn.execute('SELECT COUNT(*) as cnt FROM products');
  console.log('Total products in DB:', countRows[0].cnt);
  
  const [imgRows] = await conn.execute('SELECT COUNT(*) as cnt FROM products WHERE images IS NOT NULL AND images != "[]"');
  console.log('Products with images:', imgRows[0].cnt);

  await conn.end();
}

main().catch(console.error);
