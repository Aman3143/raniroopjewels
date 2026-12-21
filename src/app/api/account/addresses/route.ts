import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import {
  createUserAddress,
  listUserAddresses,
} from "@/lib/addresses/service";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const { user } = await requireAuth();
    const addresses = await listUserAddresses(user.id);
    return NextResponse.json({ addresses }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth();
    const body = await request.json();
    const address = await createUserAddress(user.id, body);
    return NextResponse.json({ address }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
