import mysql from 'mysql2/promise';
import { readFileSync } from 'fs';

// Load product data
const products = JSON.parse(readFileSync('/home/ubuntu/ferly_all_products.json', 'utf8'));

// Category mapping: normalize category names from Ferly to our slugs
const CATEGORY_MAP = {
  'LIVING': 'living',
  'SECTIONAL': 'living',
  'SOFA': 'living',
  'SOFAS': 'living',
  'CHAIR': 'living',
  'CHAIRS': 'living',
  'TV STAND': 'living',
  'CONSOLE': 'living',
  'COFFEE TABLE': 'living',
  'SIDE TABLE': 'living',
  'DINING': 'dining',
  'DINING TABLE': 'dining',
  'DINING CHAIR': 'dining',
  'BAR STOOL': 'dining',
  'BAR CHAIR': 'dining',
  'SIDEBOARD': 'dining',
  'BEDROOM': 'bedroom',
  'BED': 'bedroom',
  'BEDS': 'bedroom',
  'HEADBOARD': 'bedroom',
  'NIGHTSTAND': 'bedroom',
  'DRESSER': 'bedroom',
  'DRAWER': 'bedroom',
  'KIDS': 'bedroom',
  'BATH': 'bath',
  'VANITY': 'bath',
  'HOME OFFICE': 'home-office',
  'DESK': 'home-office',
  'SHELF': 'home-office',
  'BOOKCASE': 'home-office',
  'OUTDOOR': 'outdoor',
  'TEAK': 'outdoor',
  'ALUMINUM': 'outdoor',
  'ALUMINIUM': 'outdoor',
  'FIREPIT': 'outdoor',
  'UMBRELLA': 'outdoor',
  'PLANTER': 'outdoor',
  'CHAISE': 'outdoor',
  'DAYBED': 'outdoor',
};

function inferCategorySlug(product) {
  const cats = (product.categories || []).map(c => c.toUpperCase());
  
  // Direct match first
  for (const cat of cats) {
    if (CATEGORY_MAP[cat]) return CATEGORY_MAP[cat];
  }
  
  // Partial match
  for (const cat of cats) {
    for (const [key, val] of Object.entries(CATEGORY_MAP)) {
      if (cat.includes(key)) return val;
    }
  }
  
  // Infer from name
  const name = product.name.toUpperCase();
  if (name.includes('SOFA') || name.includes('SECTIONAL') || name.includes('LOVESEAT')) return 'living';
  if (name.includes('COFFEE TABLE') || name.includes('SIDE TABLE') || name.includes('TV STAND') || name.includes('CONSOLE')) return 'living';
  if (name.includes('DINING TABLE') || name.includes('DINING CHAIR') || name.includes('SIDEBOARD') || name.includes('BAR CHAIR') || name.includes('BAR STOOL')) return 'dining';
  if (name.includes('BED') || name.includes('CANOPY') || name.includes('HEADBOARD') || name.includes('NIGHTSTAND') || name.includes('DRESSER') || name.includes('DRAWER') || name.includes('CHEST')) return 'bedroom';
  if (name.includes('BATH') || name.includes('VANITY') || name.includes('CABINET')) return 'bath';
  if (name.includes('DESK') || name.includes('SHELF') || name.includes('BOOKCASE')) return 'home-office';
  if (name.includes('TEAK') || name.includes('ALUMIN') || name.includes('FIREPIT') || name.includes('UMBRELLA') || name.includes('PLANTER') || name.includes('CHAISE') || name.includes('DAYBED')) return 'outdoor';
  if (name.includes('CHAIR') || name.includes('OTTOMAN') || name.includes('BENCH')) return 'living';
  
  return 'living';
}

function slugify(str) {
  return str.toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
    .substring(0, 490);
}

async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  
  console.log(`Seeding ${products.length} real products...`);
  
  // Clear existing data
  await conn.execute('DELETE FROM quoteItems');
  await conn.execute('DELETE FROM quoteRequests');
  await conn.execute('DELETE FROM products');
  await conn.execute('DELETE FROM categories');
  
  // Insert categories
  const categoryDefs = [
    { id: 1, name: 'Living', slug: 'living', parentId: null },
    { id: 2, name: 'Dining', slug: 'dining', parentId: null },
    { id: 3, name: 'Bedroom', slug: 'bedroom', parentId: null },
    { id: 4, name: 'Bath', slug: 'bath', parentId: null },
    { id: 5, name: 'Home Office', slug: 'home-office', parentId: null },
    { id: 6, name: 'Outdoor', slug: 'outdoor', parentId: null },
  ];
  
  for (const cat of categoryDefs) {
    await conn.execute(
      'INSERT INTO categories (id, name, slug, parentId) VALUES (?, ?, ?, ?)',
      [cat.id, cat.name, cat.slug, cat.parentId]
    );
  }
  console.log(`Inserted ${categoryDefs.length} categories`);
  
  const catSlugToId = { 'living': 1, 'dining': 2, 'bedroom': 3, 'bath': 4, 'home-office': 5, 'outdoor': 6 };
  
  // Insert products
  let inserted = 0;
  let failed = 0;
  const slugCounts = {};
  
  for (const product of products) {
    const catSlug = inferCategorySlug(product);
    const categoryId = catSlugToId[catSlug] || 1;
    
    // Generate unique slug
    let baseSlug = slugify(product.name);
    if (!baseSlug) baseSlug = 'product';
    slugCounts[baseSlug] = (slugCounts[baseSlug] || 0) + 1;
    const slug = slugCounts[baseSlug] > 1 ? `${baseSlug}-${slugCounts[baseSlug]}` : baseSlug;
    
    const images = product.images || [];
    const imagesJson = images.length > 0 ? JSON.stringify(images) : null;
    
    // Price as string (schema uses varchar for price)
    const price = product.price || null;
    
    try {
      await conn.execute(
        `INSERT INTO products (name, slug, sku, description, dimensions, price, images, categoryId)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          product.name.substring(0, 499),
          slug,
          product.sku ? product.sku.substring(0, 99) : null,
          product.description ? product.description.substring(0, 5000) : null,
          product.dimensions ? product.dimensions.substring(0, 499) : null,
          price,
          imagesJson,
          categoryId
        ]
      );
      inserted++;
    } catch (err) {
      console.error(`Failed to insert "${product.name}": ${err.message}`);
      failed++;
    }
  }
  
  console.log(`\n✅ Inserted ${inserted} products (${failed} failed)`);
  
  // Show breakdown by category
  const [rows] = await conn.execute(`
    SELECT c.name, COUNT(p.id) as count 
    FROM categories c 
    LEFT JOIN products p ON p.categoryId = c.id 
    GROUP BY c.id, c.name 
    ORDER BY count DESC
  `);
  console.log('\nProducts by category:');
  for (const row of rows) {
    console.log(`  ${row.name}: ${row.count}`);
  }
  
  await conn.end();
}

main().catch(console.error);
