/**
 * Image migration script: downloads all product images from ferlyliving.com
 * and re-uploads them to our own S3 storage, then updates the database.
 * 
 * Run: node scripts/migrate-images.mjs
 */

import mysql from 'mysql2/promise';
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import https from 'https';
import http from 'http';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROGRESS_FILE = join(__dirname, 'migrate-images-progress.json');
const CONCURRENCY = 5;
const BATCH_SIZE = 50;

const FORGE_API_URL = process.env.BUILT_IN_FORGE_API_URL;
const FORGE_API_KEY = process.env.BUILT_IN_FORGE_API_KEY;
const DATABASE_URL = process.env.DATABASE_URL;

if (!FORGE_API_URL || !FORGE_API_KEY || !DATABASE_URL) {
  console.error('Missing required env vars: BUILT_IN_FORGE_API_URL, BUILT_IN_FORGE_API_KEY, DATABASE_URL');
  process.exit(1);
}

// Load progress from previous run
let progress = {};
if (existsSync(PROGRESS_FILE)) {
  try {
    progress = JSON.parse(readFileSync(PROGRESS_FILE, 'utf8'));
    console.log(`Resuming from previous run. ${Object.keys(progress).length} URLs already migrated.`);
  } catch(e) {}
}

function saveProgress() {
  writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

/**
 * Download a URL as a Buffer using Node's built-in http/https.
 * Follows up to 3 redirects.
 */
async function downloadBuffer(url, redirectCount = 0) {
  if (redirectCount > 3) throw new Error('Too many redirects');
  
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://ferlyliving.com/',
        'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
      },
      timeout: 30000,
    }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307 || res.statusCode === 308) {
        const location = res.headers.location;
        if (!location) return reject(new Error('Redirect with no location'));
        res.resume();
        return resolve(downloadBuffer(location, redirectCount + 1));
      }
      
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

/**
 * Upload a buffer to S3 via the Forge storage proxy.
 * Returns the public URL.
 */
async function uploadToS3(buffer, key, contentType = 'image/jpeg') {
  const uploadUrl = new URL('v1/storage/upload', FORGE_API_URL.replace(/\/$/, '') + '/');
  uploadUrl.searchParams.set('path', key);
  
  const res = await fetch(uploadUrl.toString(), {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${FORGE_API_KEY}`,
      'Content-Type': contentType,
    },
    body: buffer,
  });
  
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upload failed ${res.status}: ${text.substring(0, 200)}`);
  }
  
  const data = await res.json();
  // The API returns { url } or { data: { url } }
  return data.url || data.data?.url || data.publicUrl;
}

/**
 * Guess content type from URL
 */
function guessContentType(url) {
  if (url.includes('.png')) return 'image/png';
  if (url.includes('.webp')) return 'image/webp';
  if (url.includes('.gif')) return 'image/gif';
  return 'image/jpeg';
}

/**
 * Generate a stable S3 key for a given source URL
 */
function makeS3Key(sourceUrl) {
  // Extract the path portion from the URL
  try {
    const u = new URL(sourceUrl);
    // e.g. /wp-content/uploads/2026/03/FL26LC002-2-1-600x600.jpg
    const path = u.pathname.replace(/^\/wp-content\/uploads\//, '');
    return `products/images/${path}`;
  } catch(e) {
    const hash = Buffer.from(sourceUrl).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 20);
    return `products/images/${hash}.jpg`;
  }
}

/**
 * Migrate a single image URL: download + upload + return new URL
 */
async function migrateImage(sourceUrl) {
  // Check cache
  if (progress[sourceUrl]) {
    return progress[sourceUrl];
  }
  
  const key = makeS3Key(sourceUrl);
  const contentType = guessContentType(sourceUrl);
  
  let buffer;
  try {
    buffer = await downloadBuffer(sourceUrl);
  } catch(e) {
    console.error(`  DOWNLOAD FAILED: ${sourceUrl} — ${e.message}`);
    return null;
  }
  
  // Check if we got an HTML captcha page instead of an image
  if (buffer.length < 5000 && buffer.toString('utf8', 0, 100).includes('<html')) {
    console.error(`  CAPTCHA/BLOCKED: ${sourceUrl}`);
    return null;
  }
  
  let newUrl;
  try {
    newUrl = await uploadToS3(buffer, key, contentType);
  } catch(e) {
    console.error(`  UPLOAD FAILED: ${sourceUrl} — ${e.message}`);
    return null;
  }
  
  if (!newUrl) {
    console.error(`  NO URL RETURNED for: ${sourceUrl}`);
    return null;
  }
  
  progress[sourceUrl] = newUrl;
  return newUrl;
}

/**
 * Process a batch of products: migrate their images and update the DB
 */
async function processBatch(conn, products) {
  for (const product of products) {
    let images;
    try {
      images = JSON.parse(product.images);
    } catch(e) {
      continue;
    }
    
    if (!images || images.length === 0) continue;
    
    // Check if all images are already migrated
    const allMigrated = images.every(u => progress[u] || !u.includes('ferlyliving.com'));
    if (allMigrated) continue;
    
    // Migrate each image
    const newImages = [];
    for (const imgUrl of images) {
      if (!imgUrl.includes('ferlyliving.com')) {
        newImages.push(imgUrl); // already on our CDN
        continue;
      }
      const newUrl = await migrateImage(imgUrl);
      if (newUrl) {
        newImages.push(newUrl);
      } else {
        // Keep original as fallback
        newImages.push(imgUrl);
      }
    }
    
    // Update DB
    await conn.execute(
      'UPDATE products SET images = ? WHERE id = ?',
      [JSON.stringify(newImages), product.id]
    );
  }
}

async function main() {
  console.log('Starting image migration...');
  console.log(`Forge API: ${FORGE_API_URL}`);
  
  const conn = await mysql.createConnection(DATABASE_URL);
  
  // Get all products with ferlyliving.com images
  const [allProducts] = await conn.execute(
    "SELECT id, images FROM products WHERE images IS NOT NULL AND images != '[]' AND images LIKE '%ferlyliving.com%'"
  );
  
  console.log(`Found ${allProducts.length} products with ferlyliving.com images to migrate`);
  
  let processed = 0;
  let succeeded = 0;
  let failed = 0;
  
  // Process in batches
  for (let i = 0; i < allProducts.length; i += BATCH_SIZE) {
    const batch = allProducts.slice(i, i + BATCH_SIZE);
    
    // Process CONCURRENCY products at a time within the batch
    for (let j = 0; j < batch.length; j += CONCURRENCY) {
      const chunk = batch.slice(j, j + CONCURRENCY);
      await Promise.all(chunk.map(p => processBatch(conn, [p])));
      processed += chunk.length;
    }
    
    // Save progress after each batch
    saveProgress();
    
    const pct = ((i + batch.length) / allProducts.length * 100).toFixed(1);
    const migratedCount = Object.keys(progress).length;
    console.log(`Progress: ${i + batch.length}/${allProducts.length} products (${pct}%) — ${migratedCount} URLs migrated`);
  }
  
  await conn.end();
  
  console.log('\nMigration complete!');
  console.log(`Total URLs migrated: ${Object.keys(progress).length}`);
  saveProgress();
}

main().catch(err => {
  console.error('Fatal error:', err);
  saveProgress();
  process.exit(1);
});
