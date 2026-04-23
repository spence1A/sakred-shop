import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

// Mapping of product slugs to their image filenames (in order)
const PRODUCT_IMAGES = {
  "coffee-table-65": [
    "FL26CT002-2-1.jpg",
    "FL26CT002-2-2.jpg",
    "FL26CT002-2-3.jpg",
    "FL26CT002-3-1.jpg",
  ],
  "coffee-table-64": [
    "FL26CT002-1-1.jpg",
    "FL26CT002-2.jpg",
    "FL26CT002-3.jpg",
    "FL26CT002-1.jpg",
  ],
  "aluminium-chair-2": [
    "FL26AS002-2.jpg",
    "FL26AS002-1.jpg",
    "FL26AS002-3.jpg",
    "FL26AS002-1-1.jpg",
    "FL26AS002-14.jpg",
  ],
  "aluminium-sofa": [
    "FL26AS002-2-1.jpg",
    "FL26AS002-2-2.jpg",
    "FL26AS002-2-3.jpg",
    "FL26AS002-3-1.jpg",
    "FL26AS002-14.jpg",
  ],
  "silenus-aluminium-sofa-复制": [
    "FL26AS002-12-1.jpg",
    "FL26AS002-12-3.jpg",
    "FL26AS002-12-2.jpg",
    "FL26AS002-13.jpg",
  ],
  "aluminium-sofa-2": [
    "FL26AS002-10-1.jpg",
    "FL26AS002-10-3.jpg",
    "FL26AS002-10-2.jpg",
    "FL26AS002-11.jpg",
  ],
  "aluminum-coffee-table-11": [
    "FL26AS002-4-1.jpg",
    "FL26AS002-4-2.jpg",
    "FL26AS002-4-3.jpg",
    "FL26AS002-5.jpg",
    "FL26AS002-14.jpg",
  ],
  "aluminum-dining-chair-15": [
    "FL26AD001-6-2.jpg",
    "FL26AD001-6-1.jpg",
    "FL26AD001-6-3.jpg",
    "FL26AD001-6-4.jpg",
    "FL26AD001-7.jpg",
    "FL26AD001-9.jpg",
    "FL26AD001-8.jpg",
  ],
  "aluminum-dining-chair-14": [
    "FL26AD001-4-2.jpg",
    "FL26AD001-4-1.jpg",
    "FL26AD001-4-3.jpg",
    "FL26AD001-4-4.jpg",
    "FL26AD001-5.jpg",
    "FL26AD001-8.jpg",
  ],
  "aluminum-dining-table-17": [
    "FL26AD001-2-1-1.jpg",
    "FL26AD001-2-2.jpg",
    "FL26AD001-3-1.jpg",
    "FL26AD001-9.jpg",
  ],
  "aluminum-dining-table-4": [
    "FL26AD001-1.jpg",
    "FL26AD001-2.jpg",
    "FL26AD001-3.jpg",
    "FL26AD001-1-1.jpg",
    "FL26AD001-8.jpg",
  ],
  "aluminum-doubel-lounge-chaise": [
    "FL26AC001-3.jpg",
    "FL26AC001-1.jpg",
    "FL26AC001-2.jpg",
    "FL26AC001-1-1.jpg",
  ],
  "aluminum-lounge-chaise-15": [
    "FL26AC001-4-1.jpg",
    "FL26AC001-4-3.jpg",
    "FL26AC001-4-2.jpg",
    "FL26AC001-5.jpg",
    "FL26AC001-6.jpg",
  ],
  "aluminum-lounge-chaise-14": [
    "FL26AC001-2-1.jpg",
    "FL26AC001-2-2.jpg",
    "FL26AC001-2-3.jpg",
    "FL26AC001-3-1.jpg",
  ],
  "aluminum-ottoman-13": [
    "FL26AS002-6-1.jpg",
    "FL26AS002-6-2.jpg",
    "FL26AS002-7.jpg",
  ],
  "aluminum-side-table-7": [
    "FL26AS002-8-1.jpg",
    "FL26AS002-8-2.jpg",
    "FL26AS002-9.jpg",
  ],
  "teak-chaise-13": [
    "FL26TC001-4-3-1.jpg",
    "FL26TC001-4-2.jpg",
    "FL26TC001-4-1.jpg",
    "FL26TC001-5.jpg",
    "FL26TC001-6.jpg",
  ],
  "bacis-teak-dining-chair-2": [
    "FL26TD002-6-2.jpg",
    "FL26TD002-6-1.jpg",
    "FL26TD002-6-3.jpg",
    "FL26TD002-6-4.jpg",
    "FL26TD002-7.jpg",
    "FL26TD002-8.jpg",
    "FL26TD002-9.jpg",
    "FL26TD002-10.jpg",
  ],
  "bacis-teak-dining-chair": [
    "FL26TD002-4-2.jpg",
    "FL26TD002-4-1.jpg",
    "FL26TD002-4-3.jpg",
    "FL26TD002-4-4.jpg",
    "FL26TD002-5.jpg",
    "FL26TD002-8.jpg",
  ],
  "bacis-teak-dining-table-2": [
    "FL26TD002-1-1.jpg",
    "FL26TD002-2.jpg",
    "FL26TD002-1.jpg",
    "FL26TD002-9.jpg",
  ],
  "bacis-teak-dining-table": [
    "FL26TD002-2-1.jpg",
    "FL26TD002-2-2.jpg",
    "FL26TD002-2-3.jpg",
    "FL26TD002-3.jpg",
    "FL26TD002-8.jpg",
    "FL26TD002-10.jpg",
  ],
  "cabinet-18": [
    "FL26LC003-1-1.jpg",
    "FL26LC003-2.jpg",
    "FL26LC003-1.jpg",
    "FL26HO001-2-1.jpg",
  ],
  "canopy-bed-11": [
    "FL26BN003-4-2.jpg",
    "FL26BN003-4-1.jpg",
    "FL26BN003-4-3.jpg",
    "FL26BN003-5.jpg",
  ],
  "console-14": [
    "FL26IC001-1-1.jpg",
    "FL26IC001-2.jpg",
    "FL26IC001-3.jpg",
    "FL26IC001-1.jpg",
    "FL26IC001-2-2.jpg",
  ],
  "desk-4": [
    "FL26HO001-1-1.jpg",
    "FL26HO001-2.jpg",
    "FL26HO001-3.jpg",
    "FL26HO001-1.jpg",
    "FL26HO001-2-1.jpg",
  ],
  "dining-table-56": [
    "FL26DT001-4-1.jpg",
    "FL26DT001-4-2.jpg",
    "FL26DT001-4-3.jpg",
    "FL26DT001-5.jpg",
    "FL26DT001-6.jpg",
  ],
  "dining-table-57": [
    "FL26DT001-2-1.jpg",
    "FL26DT001-2-2.jpg",
    "FL26DT001-2-3.jpg",
    "FL26DT001-3-1.jpg",
    "FL26DT001-7.jpg",
  ],
  "drawer-chest-44": [
    "FL26BD004-2-1.jpg",
    "FL26BD004-2-2.jpg",
    "FL26BD004-2-3.jpg",
    "FL26BD004-3-2.jpg",
  ],
  "drawer-chest-43": [
    "FL26BD004-1.jpg",
    "FL26BD004-2.jpg",
    "FL26BD004-3-1.jpg",
    "FL26BD004-1-1.jpg",
  ],
  "extension-dining-table": [
    "FL26DT001-1-1.jpg",
    "FL26DT001-2.jpg",
    "FL26DT001-3.jpg",
    "FL26DT001-1.jpg",
  ],
  "nightstand-63": [
    "FL26BN003-8-1-1.jpg",
    "FL26BN003-8-2.jpg",
    "FL26BN003-8-3.jpg",
    "FL26BN003-9.jpg",
    "FL26BN003-11.jpg",
  ],
  "nightstand-64": [
    "FL26BN003-6-1.jpg",
    "FL26BN003-6-2.jpg",
    "FL26BN003-6-3.jpg",
    "FL26BN003-7.jpg",
    "FL26BN003-10.jpg",
  ],
  "sideboard-32": [
    "FL26SB001-2-1.jpg",
    "FL26SB001-2-2.jpg",
    "FL26SB001-2-3.jpg",
    "FL26SB001-3-1.jpg",
  ],
  "sideboard-33": [
    "FL26SB001-1-1.jpg",
    "FL26SB001-2.jpg",
    "FL26SB001-3.jpg",
    "FL26SB001-1.jpg",
  ],
  "tv-stand-复制": [
    "FL26TV001-1-1.jpg",
    "FL26TV001-2.jpg",
    "FL26TV001-3.jpg",
    "FL26TV001-1.jpg",
  ],
  "dining-table-27": [
    "FL24TD058-21.jpg",
    "FL24TD058-22.jpg",
    "FL24TD058-2-2.jpg",
    "FL24TD058.jpg",
    "FL26TD004-4-1.jpg",
  ],
  "teak-dining-chair-13": [
    "FL26TD004-3.jpg",
    "FL26TD004-1.jpg",
    "FL26TD004-4.jpg",
    "FL26TD004-1-1.jpg",
    "FL26TD004-4-1.jpg",
  ],
  "teak-dining-chair-12": [
    "FL26TD004-2-3.jpg",
    "FL26TD004-2-1.jpg",
    "FL26TD004-2-2.jpg",
    "FL26TD004-2-4.jpg",
    "FL26TD004-3-1.jpg",
    "FL26TD004-4-1.jpg",
  ],
  "lund-teak-coffee-table": [
    "FL24TS068-7-1.jpg",
    "FL24TS068-7-2.jpg",
    "FL24TS068-7-3.jpg",
  ],
  "lund-teak-side-table": [
    "FL24TS068-10-1.jpg",
    "FL24TS068-10-2.jpg",
    "FL24TS068-10-3.jpg",
  ],
  "lund-teak-side-table-2": [
    "FL24TS068-9-1.jpg",
    "FL24TS068-9-2.jpg",
    "FL24TS068-9-3.jpg",
  ],
  "teak-chaise-14": [
    "FL26TC003-3.jpg",
    "FL26TC003-2.jpg",
    "FL26TC003-1.jpg",
    "FL26TC003-1-1.jpg",
  ],
  "teak-dining-chair-10": [
    "FL26TD003-2-3.jpg",
    "FL26TD003-2-1.jpg",
    "FL26TD003-2-2.jpg",
    "FL26TD003-2-4.jpg",
    "FL26TD003-3.jpg",
  ],
  "teak-dining-table-17": [
    "FL26TD003-6-1.jpg",
    "FL26TD003-6-2.jpg",
    "FL26TD003-6-3.jpg",
    "FL26TD003-7.jpg",
  ],
  "teak-dining-table-18": [
    "FL26TD003-1.jpg",
    "FL26TD003-2.jpg",
    "FL26TD003-1-1.jpg",
  ],
};

// Read S3 URLs from the mapping file
const s3Mapping = {};
const s3UrlsFile = '/tmp/s3_urls.txt';
if (fs.existsSync(s3UrlsFile)) {
  const lines = fs.readFileSync(s3UrlsFile, 'utf-8').trim().split('\n');
  for (const line of lines) {
    const [filename, s3path] = line.split(' ');
    s3Mapping[filename] = `https://manus-storage.s3.amazonaws.com${s3path}`;
  }
}

console.log(`Loaded ${Object.keys(s3Mapping).length} S3 URLs`);

async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  
  let updated = 0;
  let skipped = 0;
  
  for (const [slug, filenames] of Object.entries(PRODUCT_IMAGES)) {
    const imageUrls = [];
    let hasAllImages = true;
    
    for (const filename of filenames) {
      if (s3Mapping[filename]) {
        imageUrls.push(s3Mapping[filename]);
      } else {
        console.log(`  WARNING: No S3 URL found for ${filename}`);
        hasAllImages = false;
      }
    }
    
    if (hasAllImages && imageUrls.length > 0) {
      await conn.execute(
        'UPDATE products SET images = ? WHERE slug = ?',
        [JSON.stringify(imageUrls), slug]
      );
      console.log(`✓ Updated ${slug}: ${imageUrls.length} images`);
      updated++;
    } else {
      console.log(`✗ Skipped ${slug}: missing S3 URLs`);
      skipped++;
    }
  }
  
  await conn.end();
  console.log(`\nUpdate complete: ${updated} products updated, ${skipped} skipped`);
}

main().catch(console.error);
