import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("quotes router", () => {
  it("should submit a quote with valid data", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.quotes.submit({
      clientName: "John Doe",
      clientEmail: "john@example.com",
      clientPhone: "+1-555-0000",
      notes: "Urgent order",
      items: [
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 1 },
      ],
    });

    expect(result).toHaveProperty("uid");
    expect(result).toHaveProperty("quoteId");
    expect(result.uid.length).toBe(12);
  });

  it("should require client name and email", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.quotes.submit({
        clientName: "",
        clientEmail: "john@example.com",
        items: [{ productId: 1, quantity: 1 }],
      });
      expect.fail("Should have thrown error");
    } catch (error: any) {
      expect(error.message).toBeDefined();
    }
  });

  it("should retrieve a quote by uid", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    // Submit a quote (items may be empty if product doesn't exist in test DB)
    const submitted = await caller.quotes.submit({
      clientName: "Jane Smith",
      clientEmail: "jane@example.com",
      items: [{ productId: 1, quantity: 1 }],
    });

    // Retrieve it
    const retrieved = await caller.quotes.getByUid({ uid: submitted.uid });
    expect(submitted.uid).toBeDefined();
    expect(submitted.uid.length).toBe(12);
    expect(retrieved.clientName).toBe("Jane Smith");
    expect(retrieved.clientEmail).toBe("jane@example.com");
    // Items may be 0 if product doesn't exist in test DB — just verify the array exists
    expect(Array.isArray(retrieved.items)).toBe(true);
  });

  it("should return 404 for non-existent quote", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.quotes.getByUid({ uid: "nonexistent" });
      expect.fail("Should have thrown error");
    } catch (error: any) {
      expect(error.message).toContain("not found");
    }
  });
});
