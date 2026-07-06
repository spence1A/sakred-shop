/**
 * fix_new_product_images.mjs
 * Re-scrapes real image URLs for the 101 new products (id >= 90090)
 * that were inserted with broken lazy-load placeholder images.
 * Uses data-large_image / data-src attributes instead of src.
 */

import mysql from 'mysql2/promise';
import * as cheerio from 'cheerio';

const DELAY_MS = 600;

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function fetchHtml(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (attempt < retries) {
        console.warn(`  Retry (${attempt + 1}) ${url}: ${err.message}`);
        await sleep(2000);
      } else {
        throw err;
      }
    }
  }
}

function extractImages(html) {
  const $ = cheerio.load(html);
  const images = [];
  const seen = new Set();

  // Strategy 1: WooCommerce gallery data-large_image attribute
  $('.woocommerce-product-gallery img').each((_, el) => {
    const large = $(el).attr('data-large_image') || $(el).attr('data-src') || '';
    if (large && !large.startsWith('data:') && !seen.has(large)) {
      seen.add(large);
      images.push(large);
    }
  });

  // Strategy 2: If still empty, try srcset (take the largest)
  if (images.length === 0) {
    $('.woocommerce-product-gallery img').each((_, el) => {
      const srcset = $(el).attr('srcset') || '';
      if (srcset) {
        // Parse srcset and pick the largest width
        const parts = srcset.split(',').map(s => s.trim().split(' '));
        let best = null, bestW = 0;
        for (const [url, w] of parts) {
          const width = parseInt(w) || 0;
          if (width > bestW) { bestW = width; best = url; }
        }
        if (best && !seen.has(best)) { seen.add(best); images.push(best); }
      }
    });
  }

  // Strategy 3: Look for wp-content/uploads URLs in the page HTML directly
  if (images.length === 0) {
    const matches = html.matchAll(/https:\/\/ferlyliving\.com\/wp-content\/uploads\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)/gi);
    for (const m of matches) {
      const url = m[0];
      // Skip thumbnails
      if (!url.match(/-\d+x\d+\.(jpg|jpeg|png|webp)$/i) && !seen.has(url)) {
        seen.add(url);
        images.push(url);
      }
    }
    // Fallback: also include 1024x1024 or largest thumbnail if nothing else
    if (images.length === 0) {
      const allMatches = [...html.matchAll(/https:\/\/ferlyliving\.com\/wp-content\/uploads\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)/gi)];
      for (const m of allMatches) {
        const url = m[0];
        if (!seen.has(url)) { seen.add(url); images.push(url); }
      }
    }
  }

  return images;
}

async function main() {
  const dbUrl = process.env.DATABASE_URL.split('?')[0];
  const conn = await mysql.createConnection({ uri: dbUrl, ssl: { rejectUnauthorized: false } });

  console.log('Connected to DB. Loading new products with broken images...');

  // Get all products with placeholder images (id >= 90090 as a proxy for newly inserted)
  const [rows] = await conn.execute(
    `SELECT id, name, slug, sku, images FROM products WHERE id >= 90090 ORDER BY id ASC`
  );

  console.log(`Found ${rows.length} products to fix.\n`);

  let fixed = 0;
  let failed = 0;
  let noImages = 0;

  for (let i = 0; i < rows.length; i++) {
    const product = rows[i];
    const ferlyUrl = `https://ferlyliving.com/product/${product.slug}/`;
    const label = `[${i + 1}/${rows.length}] ${product.name} (${product.sku || 'no-sku'})`;

    await sleep(DELAY_MS);

    let html;
    try {
      html = await fetchHtml(ferlyUrl);
    } catch (err) {
      console.error(`  ${label} → FETCH FAILED: ${err.message}`);
      failed++;
      continue;
    }

    // Check if page 404'd
    if (html.includes("That page can't be found") || html.includes('Page not found')) {
      console.warn(`  ${label} → 404 (slug may have changed)`);
      failed++;
      continue;
    }

    const images = extractImages(html);

    if (images.length === 0) {
      console.warn(`  ${label} → no images found`);
      noImages++;
      continue;
    }

    await conn.execute(
      `UPDATE products SET images = ?, updatedAt = NOW() WHERE id = ?`,
      [JSON.stringify(images), product.id]
    );

    console.log(`  ${label} → fixed (${images.length} images): ${images[0].substring(0, 60)}...`);
    fixed++;
  }

  await conn.end();

  console.log(`\n✅ Done.`);
  console.log(`  Fixed: ${fixed}`);
  console.log(`  Failed (fetch/404): ${failed}`);
  console.log(`  No images found: ${noImages}`);
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
