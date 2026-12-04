import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { listAccessibleCases } from "@/lib/cases-db";
import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/types";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const role = session.user.role as Role;
    const cases = await listAccessibleCases({
      id: session.user.id,
      role,
    });
    const rejectedReferrals =
      role === "coordinator" && cases.length > 0
        ? await prisma.referral.groupBy({
            by: ["caseId"],
            where: {
              caseId: { in: cases.map((item) => item.id) },
              status: "rejected",
            },
            _count: { _all: true },
          })
        : [];
    const rejectedReferralCounts = new Map(
      rejectedReferrals.map(({ caseId, _count }) => [caseId, _count._all])
    );

    return NextResponse.json(
      cases.map((item) => ({
        id: item.id,
        patientCode: item.patientCode,
        resultIssuedAt: item.resultIssuedAt.toISOString(),
        status: item.status,
        ownerName: item.owner?.name ?? null,
        ownerRole: item.owner?.role ?? null,
        updatedAt: item.updatedAt.toISOString(),
        timelineCount: item._count.timeline,
        referralCount: item._count.referrals,
        rejectedReferralCount: rejectedReferralCounts.get(item.id) ?? 0,
      }))
    );
  } catch (error) {
    console.error("Failed to load cases.", error);
    return NextResponse.json(
      { error: "Failed to load cases" },
      { status: 500 }
    );
  }
}
