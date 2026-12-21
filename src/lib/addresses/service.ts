import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { addressSchema, updateAddressSchema } from "@/lib/validation/auth";

export async function listUserAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
}

export async function createUserAddress(userId: string, input: unknown) {
  const data = addressSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    const existingCount = await tx.address.count({ where: { userId } });
    const shouldBeDefault = data.isDefault || existingCount === 0;

    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        userId,
        fullName: data.fullName,
        phone: data.phone,
        line1: data.line1,
        line2: data.line2 ?? null,
        landmark: data.landmark ?? null,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        isDefault: shouldBeDefault,
      },
    });
  });
}

export async function updateUserAddress(
  userId: string,
  addressId: string,
  input: unknown
) {
  const data = updateAddressSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      throw new AppError("Address not found.", 404, "ADDRESS_NOT_FOUND");
    }

    if (data.isDefault === true) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }

    return tx.address.update({
      where: { id: addressId },
      data,
    });
  });
}

export async function deleteUserAddress(userId: string, addressId: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      throw new AppError("Address not found.", 404, "ADDRESS_NOT_FOUND");
    }

    await tx.address.delete({ where: { id: addressId } });

    // If deleted address was default, promote the most recent remaining address
    if (existing.isDefault) {
      const next = await tx.address.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });
      if (next) {
        await tx.address.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    }

    return { deleted: true };
  });
}
