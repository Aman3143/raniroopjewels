import { describe, expect, it, afterAll } from "vitest";
import { InventoryChangeReason, Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  loginUser,
  logoutByRawToken,
  registerCustomer,
} from "@/lib/auth/service";
import { requireAdmin, requireAuth } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import { createDatabaseSession } from "@/lib/auth/session";
import {
  createUserAddress,
  listUserAddresses,
} from "@/lib/addresses/service";
import {
  adjustInventoryByAdmin,
  reserveInventoryAtomic,
} from "@/lib/inventory/service";
import { AppError } from "@/lib/errors";

const hasDatabase = Boolean(process.env.DATABASE_URL);
const describeDb = hasDatabase ? describe : describe.skip;

describeDb("Phase 2 Live PostgreSQL Integration (Auth, RBAC, Addresses, Inventory)", () => {
  const runId = `test_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const customerEmail = `customer.${runId}@example.com`;
  const adminEmail = `admin.${runId}@example.com`;

  const createdUserIds: string[] = [];
  let createdCategoryId: string | null = null;
  let createdProductId: string | null = null;
  const createdVariantIds: string[] = [];

  afterAll(async () => {
    // Clean up ONLY records created by this test run — never reset or drop tables
    if (createdVariantIds.length > 0) {
      await prisma.inventoryLog.deleteMany({
        where: { variantId: { in: createdVariantIds } },
      });
    }
    if (createdProductId) {
      await prisma.product.deleteMany({ where: { id: createdProductId } });
    }
    if (createdCategoryId) {
      await prisma.category.deleteMany({ where: { id: createdCategoryId } });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  });

  it("verifies live database connectivity", async () => {
    const res = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    expect(res[0]?.ok).toBe(1);
  });

  it("registers a customer, prevents duplicate emails, logs in/out, and enforces RBAC", async () => {
    // 1. Registration assigns CUSTOMER role
    const reg = await registerCustomer({
      name: "Test Customer",
      email: customerEmail,
      phone: "9876543210",
      password: "CustomerPass@123",
    });
    createdUserIds.push(reg.user.id);
    expect(reg.user.role).toBe(Role.CUSTOMER);

    // 2. Duplicate email blocked with 409
    await expect(
      registerCustomer({
        name: "Duplicate",
        email: customerEmail,
        password: "CustomerPass@123",
      })
    ).rejects.toMatchObject({ statusCode: 409, code: "EMAIL_ALREADY_EXISTS" });

    // 3. Valid session authorizes requireAuth() but is FORBIDDEN (403) on requireAdmin()
    const authCtx = await requireAuth(reg.rawToken);
    expect(authCtx.user.id).toBe(reg.user.id);
    await expect(requireAdmin(reg.rawToken)).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN",
    });

    // 4. Logout revokes DB session immediately
    await logoutByRawToken(reg.rawToken);
    await expect(requireAuth(reg.rawToken)).rejects.toMatchObject({
      statusCode: 401,
      code: "UNAUTHORIZED",
    });

    // 5. Invalid credentials rejected with 401
    await expect(
      loginUser({ email: customerEmail, password: "WrongPassword99" })
    ).rejects.toMatchObject({ statusCode: 401, code: "INVALID_CREDENTIALS" });

    // 6. Valid login issues new active session
    const loggedIn = await loginUser({
      email: customerEmail,
      password: "CustomerPass@123",
    });
    const activeCtx = await requireAuth(loggedIn.rawToken);
    expect(activeCtx.user.email).toBe(customerEmail);

    // 7. Admin user passes requireAdmin()
    const adminUser = await prisma.user.create({
      data: {
        name: "Test Admin",
        email: adminEmail,
        passwordHash: await hashPassword("AdminStrong#2026"),
        role: Role.ADMIN,
      },
    });
    createdUserIds.push(adminUser.id);
    const adminSession = await createDatabaseSession(adminUser.id);
    const adminCtx = await requireAdmin(adminSession.rawToken);
    expect(adminCtx.user.role).toBe(Role.ADMIN);

    // 8. Address single-default invariant works cleanly
    await createUserAddress(reg.user.id, {
      fullName: "Test Customer",
      phone: "9876543210",
      line1: "101 Ivory Heights",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400053",
      isDefault: true,
    });
    await createUserAddress(reg.user.id, {
      fullName: "Test Customer",
      phone: "9876543210",
      line1: "202 Pearl Residency",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411001",
      isDefault: true,
    });
    const addrs = await listUserAddresses(reg.user.id);
    expect(addrs).toHaveLength(2);
    expect(addrs.filter((a) => a.isDefault)).toHaveLength(1);
    expect(addrs[0].pincode).toBe("411001");
  });

  it("enforces atomic inventory reservation, concurrency safety, and zero-stock rollback", async () => {
    const category = await prisma.category.create({
      data: {
        name: `Test Cat ${runId}`,
        slug: `test-cat-${runId}`,
      },
    });
    createdCategoryId = category.id;

    const product = await prisma.product.create({
      data: {
        title: `Test Ring ${runId}`,
        slug: `test-ring-${runId}`,
        categoryId: category.id,
        status: "ACTIVE",
      },
    });
    createdProductId = product.id;

    const [v1, v2] = await Promise.all([
      prisma.productVariant.create({
        data: {
          productId: product.id,
          sku: `SKU-A-${runId}`,
          name: "Gold",
          priceInPaise: 19900n,
          stockQty: 5,
          isDefault: true,
        },
      }),
      prisma.productVariant.create({
        data: {
          productId: product.id,
          sku: `SKU-B-${runId}`,
          name: "Rose Gold",
          priceInPaise: 24900n,
          stockQty: 1,
          isDefault: false,
        },
      }),
    ]);
    createdVariantIds.push(v1.id, v2.id);

    // 1. Atomic shortage check: v1 has 5, v2 has 1; requesting 2 of each must deduct ZERO from v1
    const shortageResult = await reserveInventoryAtomic(
      [
        { variantId: v1.id, quantity: 2 },
        { variantId: v2.id, quantity: 2 },
      ],
      { reason: InventoryChangeReason.ORDER_CONFIRMED, referenceId: "ORD-SHORT" }
    );
    expect(shortageResult.ok).toBe(false);

    const v1AfterShortage = await prisma.productVariant.findUniqueOrThrow({
      where: { id: v1.id },
    });
    expect(v1AfterShortage.stockQty).toBe(5); // Untouched!

    // 2. Concurrent race: two simultaneous reservations of qty=3 against stockQty=5
    // Exactly ONE must succeed (leaving stockQty=2) and ONE must report shortage (never negative!)
    const [r1, r2] = await Promise.all([
      reserveInventoryAtomic([{ variantId: v1.id, quantity: 3 }], {
        reason: InventoryChangeReason.ORDER_CONFIRMED,
        referenceId: "ORD-RACE-1",
      }),
      reserveInventoryAtomic([{ variantId: v1.id, quantity: 3 }], {
        reason: InventoryChangeReason.ORDER_CONFIRMED,
        referenceId: "ORD-RACE-2",
      }),
    ]);

    const successes = [r1, r2].filter((r) => r.ok);
    const failures = [r1, r2].filter((r) => !r.ok);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);

    const v1AfterRace = await prisma.productVariant.findUniqueOrThrow({
      where: { id: v1.id },
    });
    expect(v1AfterRace.stockQty).toBe(2);

    // 3. Admin negative stock guard prevents dropping below 0
    await expect(
      adjustInventoryByAdmin({
        variantId: v1.id,
        changeQty: -5,
        adminUserId: createdUserIds[0],
      })
    ).rejects.toBeInstanceOf(AppError);
  });
});
