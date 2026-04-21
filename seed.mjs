import { drizzle } from "drizzle-orm/mysql2";
import { categories, products } from "./drizzle/schema";
import dotenv from "dotenv";

dotenv.config();

const db = drizzle(process.env.DATABASE_URL);

const sampleCategories = [
  { name: "Living", slug: "living" },
  { name: "Dining", slug: "dining" },
  { name: "Bedroom", slug: "bedroom" },
  { name: "Bath", slug: "bath" },
  { name: "Home Office", slug: "home-office" },
  { name: "Outdoor", slug: "outdoor" },
];

const sampleProducts = [
  {
    name: "CALLISTO King Size Bed",
    slug: "callisto-king-size-bed",
    sku: "FL26LC001",
    description: "Handcrafted king size bed with fine wood veneers and elegant design. Each piece is unique.",
    dimensions: "80\"W x 84\"L x 48\"H",
    price: "$4,200",
    categoryId: 3,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24BD001-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Wood with fine veneers",
      finish: "Glossy",
      style: "Contemporary",
    }),
  },
  {
    name: "CALLISTO Cabinet",
    slug: "callisto-cabinet",
    sku: "FL26LC004",
    description: "Luxury sideboard cabinet with handcrafted veneers. Perfect for dining or living spaces.",
    dimensions: "45.5\"W x 18\"D x 91\"H",
    price: "$3,800",
    categoryId: 2,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24SB001-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Wood with burl veneer",
      finish: "Sanded and buffed",
      style: "Modern",
    }),
  },
  {
    name: "AEGINA Teak Coffee Table",
    slug: "aegina-teak-coffee-table",
    sku: "FL26OD002",
    description: "Premium teak coffee table, perfect for indoor or outdoor use. Weather-resistant and durable.",
    dimensions: "48\"W x 24\"D x 18\"H",
    price: "$1,200",
    categoryId: 1,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24CT001-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Teak wood",
      finish: "Natural",
      style: "Minimalist",
    }),
  },
  {
    name: "OSAGE Bath Double Vanity",
    slug: "osage-bath-double-vanity",
    sku: "FL26BA001",
    description: "Luxury double vanity for the bathroom. Handcrafted with premium materials.",
    dimensions: "72\"W x 22\"D x 36\"H",
    price: "$2,800",
    categoryId: 4,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24BV001-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Marble and wood",
      finish: "Polished",
      style: "Luxury",
    }),
  },
  {
    name: "SILENUS Bar Chair",
    slug: "silenus-bar-chair",
    sku: "FL26LV001",
    description: "Elegant bar chair with upholstered seat. Perfect for kitchen islands or bars.",
    dimensions: "18\"W x 20\"D x 36\"H",
    price: "$450",
    categoryId: 1,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24BC001-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Wood frame with upholstery",
      finish: "Fabric",
      style: "Contemporary",
    }),
  },
  {
    name: "Travertine Coffee Table",
    slug: "travertine-coffee-table",
    sku: "FL26LV002",
    description: "Sophisticated travertine coffee table with natural stone top. A statement piece.",
    dimensions: "48\"W x 28\"D x 16\"H",
    price: "$1,600",
    categoryId: 1,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24CT002-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Travertine stone",
      finish: "Polished",
      style: "Luxury",
    }),
  },
  {
    name: "Teak Dining Table",
    slug: "teak-dining-table",
    sku: "FL26DI001",
    description: "Premium teak dining table, seats 8-10. Timeless elegance for any dining room.",
    dimensions: "96\"W x 48\"D x 30\"H",
    price: "$3,200",
    categoryId: 2,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24DT001-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Teak wood",
      finish: "Natural",
      style: "Contemporary",
    }),
  },
  {
    name: "Aluminum Outdoor Sofa",
    slug: "aluminum-outdoor-sofa",
    sku: "FL26OD003",
    description: "Durable aluminum outdoor sofa with weather-resistant cushions. Perfect for patios.",
    dimensions: "84\"W x 36\"D x 32\"H",
    price: "$2,400",
    categoryId: 6,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24OS001-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Aluminum frame",
      finish: "Powder coated",
      style: "Modern",
    }),
  },
  {
    name: "Desk with Drawers",
    slug: "desk-with-drawers",
    sku: "FL26HO001",
    description: "Elegant home office desk with storage drawers. Perfect for any workspace.",
    dimensions: "60\"W x 30\"D x 30\"H",
    price: "$1,400",
    categoryId: 5,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24DK001-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Wood",
      finish: "Matte",
      style: "Minimalist",
    }),
  },
  {
    name: "Nightstand",
    slug: "nightstand",
    sku: "FL26BD001",
    description: "Sleek nightstand with drawer storage. Complements any bedroom style.",
    dimensions: "24\"W x 18\"D x 28\"H",
    price: "$650",
    categoryId: 3,
    images: JSON.stringify([
      "https://ferlyliving.com/wp-content/uploads/2024/05/FL24NS001-1.jpg",
    ]),
    additionalInfo: JSON.stringify({
      material: "Wood",
      finish: "Glossy",
      style: "Contemporary",
    }),
  },
];

async function seed() {
  try {
    console.log("Seeding categories...");
    for (const cat of sampleCategories) {
      await db.insert(categories).values(cat);
    }
    console.log(`✓ Seeded ${sampleCategories.length} categories`);

    console.log("Seeding products...");
    for (const prod of sampleProducts) {
      await db.insert(products).values(prod);
    }
    console.log(`✓ Seeded ${sampleProducts.length} products`);

    console.log("✓ Seed complete!");
    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error);
    process.exit(1);
  }
}

seed().catch(console.error);
