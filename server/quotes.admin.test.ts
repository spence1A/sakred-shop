import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createAdminContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-admin",
      name: "Admin",
      email: "admin@test.com",
      role: "admin",
      loginMethod: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createUserContext(): TrpcContext {
  return {
    user: {
      id: 2,
      openId: "test-user",
      name: "User",
      email: "user@test.com",
      role: "user",
      loginMethod: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("quotes.adminUpdateStatus", () => {
  it("should reject unauthenticated callers", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    try {
      await caller.quotes.adminUpdateStatus({ uid: "anyuid", status: "quoted" });
      expect.fail("Should have thrown");
    } catch (err: any) {
      expect(err.message).toBeDefined();
    }
  });

  it("should reject non-admin users", async () => {
    const caller = appRouter.createCaller(createUserContext());
    try {
      await caller.quotes.adminUpdateStatus({ uid: "anyuid", status: "quoted" });
      expect.fail("Should have thrown");
    } catch (err: any) {
      expect(err.message).toBeDefined();
    }
  });

  it("should accept all valid status values for admin", async () => {
    // Submit a quote first so we have a real UID
    const publicCaller = appRouter.createCaller(createPublicContext());
    const submitted = await publicCaller.quotes.submit({
      clientName: "Status Test",
      clientEmail: "status@test.com",
      items: [{ productId: 1, quantity: 1 }],
    });

    const adminCaller = appRouter.createCaller(createAdminContext());
    const validStatuses = ["pending", "quoted", "accepted", "declined"] as const;

    for (const status of validStatuses) {
      const result = await adminCaller.quotes.adminUpdateStatus({
        uid: submitted.uid,
        status,
      });
      expect(result.success).toBe(true);
    }
  });

  it("should reject invalid status values", async () => {
    const adminCaller = appRouter.createCaller(createAdminContext());
    try {
      await adminCaller.quotes.adminUpdateStatus({
        uid: "anyuid",
        status: "completed" as any, // old enum value — should be rejected
      });
      expect.fail("Should have thrown");
    } catch (err: any) {
      expect(err.message).toBeDefined();
    }
  });

  it("should persist the status change (verify via adminGetById)", async () => {
    // Submit a quote
    const publicCaller = appRouter.createCaller(createPublicContext());
    const submitted = await publicCaller.quotes.submit({
      clientName: "Persist Test",
      clientEmail: "persist@test.com",
      items: [{ productId: 1, quantity: 1 }],
    });

    const adminCaller = appRouter.createCaller(createAdminContext());

    // Update to "accepted"
    await adminCaller.quotes.adminUpdateStatus({ uid: submitted.uid, status: "accepted" });

    // Verify the change persisted
    const retrieved = await adminCaller.quotes.adminGetById({ uid: submitted.uid });
    expect(retrieved.status).toBe("accepted");
  });
});
