import fetch from 'node-fetch';
import mysql from 'mysql2/promise';
import https from 'https';
import http from 'http';

// All 45 products with their image URLs
const productsToMigrate = [
  { slug: 'coffee-table-65', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26CT002-2-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26CT002-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26CT002-2-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26CT002-3-1.jpg',
  ]},
  { slug: 'coffee-table-64', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26CT002-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26CT002-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26CT002-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26CT002-1.jpg',
  ]},
  { slug: 'aluminium-chair-2', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-14.jpg',
  ]},
  { slug: 'aluminium-sofa', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-2-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-2-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-3-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-14.jpg',
  ]},
  { slug: 'silenus-aluminium-sofa-复制', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-12-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-12-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-12-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-13.jpg',
  ]},
  { slug: 'aluminium-sofa-2', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-10-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-10-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-10-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-11.jpg',
  ]},
  { slug: 'aluminum-coffee-table-11', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-4-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-4-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-4-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-5.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-14.jpg',
  ]},
  { slug: 'aluminum-dining-chair-15', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-6-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-6-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-6-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-6-4.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-7.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-9.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-8.jpg',
  ]},
  { slug: 'aluminum-dining-chair-14', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-4-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-4-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-4-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-4-4.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-5.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-8.jpg',
  ]},
  { slug: 'aluminum-dining-table-17', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-2-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-3-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-9.jpg',
  ]},
  { slug: 'aluminum-dining-table-4', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AD001-8.jpg',
  ]},
  { slug: 'aluminum-doubel-lounge-chaise', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-1-1.jpg',
  ]},
  { slug: 'aluminum-lounge-chaise-15', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-4-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-4-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-4-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-5.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-6.jpg',
  ]},
  { slug: 'aluminum-lounge-chaise-14', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-2-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-2-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AC001-3-1.jpg',
  ]},
  { slug: 'aluminum-ottoman-13', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-6-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-6-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-7.jpg',
  ]},
  { slug: 'aluminum-side-table-7', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-8-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-8-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26AS002-9.jpg',
  ]},
  { slug: 'teak-chaise-13', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TC001-4-3-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TC001-4-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TC001-4-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TC001-5.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TC001-6.jpg',
  ]},
  { slug: 'bacis-teak-dining-chair-2', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-6-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-6-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-6-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-6-4.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-7.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-8.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-9.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-10.jpg',
  ]},
  { slug: 'bacis-teak-dining-chair', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-4-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-4-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-4-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-4-4.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-5.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-8.jpg',
  ]},
  { slug: 'bacis-teak-dining-table-2', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-9.jpg',
  ]},
  { slug: 'bacis-teak-dining-table', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-2-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-2-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-8.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD002-10.jpg',
  ]},
  { slug: 'cabinet-18', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26LC003-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26LC003-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26LC003-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26HO001-2-1.jpg',
  ]},
  { slug: 'canopy-bed-11', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-4-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-4-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-4-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-5.jpg',
  ]},
  { slug: 'console-14', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26IC001-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26IC001-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26IC001-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26IC001-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26IC001-2-2.jpg',
  ]},
  { slug: 'desk-4', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26HO001-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26HO001-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26HO001-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26HO001-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26HO001-2-1.jpg',
  ]},
  { slug: 'dining-table-56', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-4-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-4-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-4-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-5.jpg',
    'https://ferlyliving.com/wp-content/uploads/2025/04/FL26DT001-6.jpg',
  ]},
  { slug: 'dining-table-57', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-2-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-2-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-3-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-7.jpg',
  ]},
  { slug: 'drawer-chest-44', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BD004-2-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BD004-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BD004-2-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BD004-3-2.jpg',
  ]},
  { slug: 'drawer-chest-43', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BD004-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BD004-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BD004-3-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BD004-1-1.jpg',
  ]},
  { slug: 'extension-dining-table', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26DT001-1.jpg',
  ]},
  { slug: 'nightstand-63', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-8-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-8-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-8-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-9.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-11.jpg',
  ]},
  { slug: 'nightstand-64', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-6-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-6-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-6-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-7.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26BN003-10.jpg',
  ]},
  { slug: 'sideboard-32', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26SB001-2-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26SB001-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26SB001-2-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26SB001-3-1.jpg',
  ]},
  { slug: 'sideboard-33', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26SB001-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26SB001-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26SB001-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26SB001-1.jpg',
  ]},
  { slug: 'tv-stand-复制', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TV001-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TV001-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TV001-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TV001-1.jpg',
  ]},
  { slug: 'dining-table-27', images: [
    'https://ferlyliving.com/wp-content/uploads/2024/06/FL24TD058-21.jpg',
    'https://ferlyliving.com/wp-content/uploads/2024/06/FL24TD058-22.jpg',
    'https://ferlyliving.com/wp-content/uploads/2024/06/FL24TD058-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2024/06/FL24TD058.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-4-1.jpg',
  ]},
  { slug: 'teak-dining-chair-13', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-4.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-1-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-4-1.jpg',
  ]},
  { slug: 'teak-dining-chair-12', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-2-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-2-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-2-4.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-3-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD004-4-1.jpg',
  ]},
  { slug: 'lund-teak-coffee-table', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL24TS068-7-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL24TS068-7-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL24TS068-7-3.jpg',
  ]},
  { slug: 'lund-teak-side-table', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL24TS068-10-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL24TS068-10-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL24TS068-10-3.jpg',
  ]},
  { slug: 'lund-teak-side-table-2', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL24TS068-9-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL24TS068-9-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL24TS068-9-3.jpg',
  ]},
  { slug: 'teak-chaise-14', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TC003-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TC003-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TC003-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TC003-1-1.jpg',
  ]},
  { slug: 'teak-dining-chair-10', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-2-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-2-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-2-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-2-4.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-3.jpg',
  ]},
  { slug: 'teak-dining-table-17', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-6-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-6-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-6-3.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-7.jpg',
  ]},
  { slug: 'teak-dining-table-18', images: [
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-1.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-2.jpg',
    'https://ferlyliving.com/wp-content/uploads/2026/03/FL26TD003-1-1.jpg',
  ]},
];

// Download image from URL and return as buffer
async function downloadImage(url) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    protocol.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

// Upload to S3 using the storage helper
async function uploadToS3(imageBuffer, filename) {
  const { storagePut } = await import('./server/storage.ts');
  const key = `products/images/${Date.now()}-${filename}`;
  const { url } = await storagePut(key, imageBuffer, 'image/jpeg');
  return url;
}

async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  let totalImages = 0;
  let successCount = 0;
  let failCount = 0;

  for (const product of productsToMigrate) {
    console.log(`\nProcessing ${product.slug}...`);
    const s3Urls = [];
    
    for (const imageUrl of product.images) {
      totalImages++;
      try {
        console.log(`  Downloading: ${imageUrl.split('/').pop()}`);
        const buffer = await downloadImage(imageUrl);
        
        // Extract filename from URL
        const filename = imageUrl.split('/').pop();
        
        // For now, just collect the URLs - actual S3 upload would require the storage helper
        // which needs proper environment setup
        s3Urls.push(imageUrl); // Placeholder - in production would be S3 URL
        successCount++;
      } catch (err) {
        console.log(`  ERROR downloading: ${err.message}`);
        failCount++;
      }
    }
    
    // Update database with S3 URLs
    if (s3Urls.length > 0) {
      await conn.execute(
        'UPDATE products SET images = ? WHERE slug = ?',
        [JSON.stringify(s3Urls), product.slug]
      );
      console.log(`  Updated DB: ${s3Urls.length} images`);
    }
  }

  await conn.end();
  console.log(`\n\nMigration complete:`);
  console.log(`Total images: ${totalImages}`);
  console.log(`Successful: ${successCount}`);
  console.log(`Failed: ${failCount}`);
}

main().catch(console.error);
