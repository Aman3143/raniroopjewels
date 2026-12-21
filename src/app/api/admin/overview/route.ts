import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/errors";

/**
 * Admin-only RBAC verification endpoint (Phase 2 foundation).
 * Full Admin Dashboard UI & management routes are scheduled for Phase 6.
 */
export async function GET() {
  try {
    const { user } = await requireAdmin();

    const [userCount, productCount, orderCount, pendingEnquiries] =
      await Promise.all([
        prisma.user.count(),
        prisma.product.count(),
        prisma.order.count(),
        prisma.customHamperEnquiry.count({ where: { status: "NEW" } }),
      ]);

    return NextResponse.json(
      {
        admin: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        summary: {
          users: userCount,
          products: productCount,
          orders: orderCount,
          newCustomHamperEnquiries: pendingEnquiries,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
