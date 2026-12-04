import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/types";

export async function listAccessibleCases(user: { id: string; role: Role }) {
  if (user.role === "coordinator") {
    return prisma.case.findMany({
      include: {
        owner: { select: { id: true, name: true, role: true } },
        _count: { select: { referrals: true, timeline: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  return prisma.case.findMany({
    where: {
      OR: [
        { ownerId: user.id },
        {
          referrals: {
            some: {
              toUserId: user.id,
              status: "pending",
            },
          },
        },
      ],
    },
    include: {
      owner: { select: { id: true, name: true, role: true } },
      _count: { select: { referrals: true, timeline: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getCaseDetail(id: string) {
  return prisma.case.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true, role: true } },
      closedBy: { select: { id: true, name: true } },
      timeline: {
        include: {
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      referrals: {
        include: {
          fromUser: { select: { id: true, name: true } },
          toUser: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function canAccessCase(
  caseOwnerId: string | null | undefined,
  user: { id: string; role: Role }
) {
  if (user.role === "coordinator") return true;
  return caseOwnerId === user.id;
}

export async function canViewCase(
  caseId: string,
  caseOwnerId: string | null | undefined,
  user: { id: string; role: Role }
) {
  if (await canAccessCase(caseOwnerId, user)) return true;
  if (user.role !== "clinician") return false;

  const pendingReferral = await prisma.referral.findFirst({
    where: {
      caseId,
      toUserId: user.id,
      status: "pending",
    },
    select: { id: true },
  });

  return pendingReferral !== null;
}

export async function listAssignableOwners() {
  return prisma.user.findMany({
    select: { id: true, name: true, role: true, email: true },
    orderBy: { name: "asc" },
  });
}

export async function listReferralRecipients(senderId: string) {
  return prisma.user.findMany({
    where: {
      id: { not: senderId },
      role: "clinician",
      deactivatedAt: null,
    },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  });
}
