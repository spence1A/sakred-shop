import mysql from 'mysql2/promise';

const conn = await mysql.createConnection(process.env.DATABASE_URL);
const [rows] = await conn.execute("SELECT images FROM products WHERE images IS NOT NULL AND images != '[]'");

const samples = {};
for (const row of rows) {
  try {
    const imgs = JSON.parse(row.images);
    for (const url of imgs) {
      const m = url.match(/uploads\/(\d{4}\/\d{2})\//);
      if (m && !samples[m[1]]) {
        samples[m[1]] = url;
      }
    }
  } catch(e) {}
}

const months = ['2026/03', '2026/04', '2025/12', '2025/06', '2024/05'];
for (const month of months) {
  console.log(`${month}: ${samples[month] || 'NO SAMPLE'}`);
}

await conn.end();
