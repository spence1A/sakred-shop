import { eq, desc, like, and, or, asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, categories, products, quoteRequests, quoteItems, InsertQuoteRequest, InsertQuoteItem } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(categories.name);
}

export async function getProductsByCategory(categoryId: number, limit = 50, offset = 0, search?: string) {
  const db = await getDb();
  if (!db) return [];
  if (search) {
    const pattern = `%${search}%`;
    return db
      .select()
      .from(products)
      .where(and(eq(products.categoryId, categoryId), or(like(products.name, pattern), like(products.sku, pattern), like(products.customName, pattern))))
      .orderBy(asc(products.id))
      .limit(limit)
      .offset(offset);
  }
  return db
    .select()
    .from(products)
    .where(eq(products.categoryId, categoryId))
    .orderBy(asc(products.id))
    .limit(limit)
    .offset(offset);
}

export async function getProductBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  return result[0];
}

export async function getAllProducts(limit = 50, offset = 0, search?: string) {
  const db = await getDb();
  if (!db) return [];
  if (search) {
    const pattern = `%${search}%`;
    return db
      .select()
      .from(products)
      .where(or(like(products.name, pattern), like(products.sku, pattern), like(products.customName, pattern)))
      .orderBy(asc(products.id))
      .limit(limit)
      .offset(offset);
  }
  return db.select().from(products).orderBy(asc(products.id)).limit(limit).offset(offset);
}

export async function getNewestProducts(limit = 6) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).orderBy(desc(products.createdAt)).limit(limit);
}

export async function createQuoteRequest(data: InsertQuoteRequest) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const result = await db.insert(quoteRequests).values(data);
  // Return the inserted quote request with its ID
  const inserted = await db.select().from(quoteRequests).where(eq(quoteRequests.uid, data.uid)).limit(1);
  return inserted[0];
}

export async function getQuoteRequestByUid(uid: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(quoteRequests).where(eq(quoteRequests.uid, uid)).limit(1);
  return result[0];
}

export async function getQuoteItems(quoteRequestId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(quoteItems).where(eq(quoteItems.quoteRequestId, quoteRequestId));
}

export async function createQuoteItem(data: InsertQuoteItem) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return db.insert(quoteItems).values(data);
}

export async function getAllQuoteRequests(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(quoteRequests).orderBy(desc(quoteRequests.createdAt)).limit(limit).offset(offset);
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result[0];
}

export async function updateQuoteStatus(
  uid: string,
  status: "pending" | "quoted" | "accepted" | "declined"
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(quoteRequests)
    .set({ status })
    .where(eq(quoteRequests.uid, uid));
}

export async function deleteQuote(uid: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Fetch the quote to get its numeric id
  const rows = await db
    .select({ id: quoteRequests.id })
    .from(quoteRequests)
    .where(eq(quoteRequests.uid, uid))
    .limit(1);
  if (rows.length === 0) throw new Error("Quote not found");
  const quoteId = rows[0].id;
  // Delete child items first (no FK cascade in this schema)
  await db.delete(quoteItems).where(eq(quoteItems.quoteRequestId, quoteId));
  // Delete the quote request itself
  await db.delete(quoteRequests).where(eq(quoteRequests.id, quoteId));
}
