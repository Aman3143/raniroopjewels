import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { handleApiError } from "@/lib/errors";
import { updateProfileSchema } from "@/lib/validation/enquiries";

export async function GET() {
  try {
    const { user } = await requireAuth();
    return NextResponse.json({ user }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { user } = await requireAuth();
    const body = await request.json();
    const data = updateProfileSchema.parse(body);

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: data.name,
        phone: data.phone ? data.phone : null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    return NextResponse.json({ user: updated }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
