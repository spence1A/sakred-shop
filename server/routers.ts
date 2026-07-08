import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { nanoid } from "nanoid";
import {
  getCategories,
  getProductsByCategory,
  getProductBySlug,
  getAllProducts,
  getNewestProducts,
  createQuoteRequest,
  getQuoteRequestByUid,
  getQuoteItems,
  createQuoteItem,
  getAllQuoteRequests,
  getProductById,
  updateQuoteStatus,
  deleteQuote,
} from "./db";
import { notifyOwner } from "./_core/notification";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Products & Categories
  categories: router({
    list: publicProcedure.query(async () => {
      return getCategories();
    }),
  }),

  products: router({
    list: publicProcedure
      .input(
        z.object({
          // Accept either categoryId (legacy) or categorySlug (preferred — avoids client-side race)
          categoryId: z.number().optional(),
          categorySlug: z.string().optional(),
          limit: z.number().default(50),
          offset: z.number().default(0),
          search: z.string().optional(),
        })
      )
      .query(async ({ input }) => {
        // Resolve slug → id server-side so the client never has to wait for categories to load
        let resolvedCategoryId = input.categoryId;
        if (!resolvedCategoryId && input.categorySlug) {
          const cats = await getCategories();
          const match = cats.find((c: any) => c.slug === input.categorySlug);
          resolvedCategoryId = match?.id;
        }
        if (resolvedCategoryId) {
          return getProductsByCategory(resolvedCategoryId, input.limit, input.offset, input.search);
        }
        return getAllProducts(input.limit, input.offset, input.search);
      }),

    newest: publicProcedure
      .input(z.object({ limit: z.number().default(6) }))
      .query(async ({ input }) => {
        return getNewestProducts(input.limit);
      }),

    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        const product = await getProductBySlug(input.slug);
        if (!product) throw new Error("Product not found");
        // Parse JSON fields; strip SKU (admin-only)
        const { sku: _sku, ...publicProduct } = product;
        return {
          ...publicProduct,
          images: product.images ? JSON.parse(product.images) : [],
          additionalInfo: product.additionalInfo ? JSON.parse(product.additionalInfo) : {},
        };
      }),
  }),

  // Quotes
  quotes: router({
    submit: publicProcedure
      .input(
        z.object({
          clientName: z.string().min(1),
          clientEmail: z.string().email(),
          clientPhone: z.string().optional(),
          notes: z.string().optional(),
          items: z.array(
            z.object({
              productId: z.number(),
              quantity: z.number().min(1),
            })
          ),
        })
      )
      .mutation(async ({ input }) => {
        const uid = nanoid(12);
        
        // Create quote request
        const quoteReq = await createQuoteRequest({
          uid,
          clientName: input.clientName,
          clientEmail: input.clientEmail,
          clientPhone: input.clientPhone || null,
          notes: input.notes || null,
        });

        if (!quoteReq || !quoteReq.id) {
          throw new Error('Failed to create quote request');
        }
        const quoteId = quoteReq.id;

    // Add items
        for (const item of input.items) {
          const product = await getProductById(item.productId);
          if (!product) continue;

          const images = product.images ? JSON.parse(product.images) : [];
          await createQuoteItem({
            quoteRequestId: quoteId,
            productId: item.productId,
            quantity: item.quantity,
            productSnapshot: JSON.stringify({
              name: product.name,
              customName: product.customName ?? null,
              sku: product.sku,
              price: product.price,
              images: images,
            }),
          });
        }

        // Notify owner
        try {
          await notifyOwner({
            title: "New Quote Request from Sakred",
            content: `${input.clientName} (${input.clientEmail}) submitted a quote request with ${input.items.length} items.\n\nView: https://sakred.manus.space/admin/quotes/${uid}`,
          });
        } catch (err) {
          console.error("Failed to notify owner:", err);
        }

        return { uid, quoteId };
      }),

    getByUid: publicProcedure
      .input(z.object({ uid: z.string() }))
      .query(async ({ input }) => {
        const quoteReq = await getQuoteRequestByUid(input.uid);
        if (!quoteReq) throw new Error("Quote not found");

        const items = await getQuoteItems(quoteReq.id);
        const itemsWithProducts = await Promise.all(
          items.map(async (item) => ({
            ...item,
            productSnapshot: item.productSnapshot ? JSON.parse(item.productSnapshot) : {},
          }))
        );

        return {
          ...quoteReq,
          items: itemsWithProducts,
        };
      }),

    adminList: protectedProcedure
      .input(
        z.object({
          limit: z.number().default(50),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        return getAllQuoteRequests(input.limit, input.offset);
      }),

    adminGetById: protectedProcedure
      .input(z.object({ uid: z.string() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const quoteReq = await getQuoteRequestByUid(input.uid);
        if (!quoteReq) throw new Error("Quote not found");

        const items = await getQuoteItems(quoteReq.id);
        const itemsWithProducts = await Promise.all(
          items.map(async (item) => ({
            ...item,
            productSnapshot: item.productSnapshot ? JSON.parse(item.productSnapshot) : {},
          }))
        );

        return {
          ...quoteReq,
          items: itemsWithProducts,
        };
      }),

    adminUpdateStatus: protectedProcedure
      .input(
        z.object({
          uid: z.string(),
          status: z.enum(["pending", "quoted", "accepted", "declined"]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        await updateQuoteStatus(input.uid, input.status);
        return { success: true };
      }),

    adminDelete: protectedProcedure
      .input(z.object({ uid: z.string() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        await deleteQuote(input.uid);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
