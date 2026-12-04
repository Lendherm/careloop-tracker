import { prisma } from "@/lib/prisma";
import type { CaseStatus } from "@/lib/types";

export const OVERDUE_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

export type QueueFilter = "overdue" | "rejected" | "unassigned";
export const QUEUE_FILTERS: QueueFilter[] = ["overdue", "rejected", "unassigned"];

export interface QueueItem {
    id: string;
    patientCode: string;
    status: CaseStatus;
    ownerName: string | null;
    resultIssuedAt: string;
    daysSinceResult: number;
    rejectedBy: string | null;
}

export async function getChaseQueue(): Promise<Record<QueueFilter, QueueItem[]>> {
    const cases = await prisma.case.findMany({
        where: { status: { notIn: ["closed", "treated"] } },
        include: { 
            owner: { select : { name: true } },
            referrals: {
                orderBy: { createdAt: "desc" },
                take: 1,
                include: { toUser: { select: { name: true } } },
            },
        },
        orderBy: { resultIssuedAt: "asc" },
    });

    const now = Date.now();
    const items: QueueItem[] = cases.map((c) => {
        const latestReferral = c.referrals[0];
        return {
            id: c.id,
            patientCode: c.patientCode,
            status: c.status as CaseStatus,
            ownerName: c.owner?.name ?? null,
            resultIssuedAt: c.resultIssuedAt.toISOString(),
            daysSinceResult: Math.floor((now - c.resultIssuedAt.getTime()) / DAY_MS),
            rejectedBy: latestReferral?.status === "rejected" ? latestReferral.toUser.name : null,
        };
    });

    return {
        overdue: items.filter((item) => item.daysSinceResult > OVERDUE_DAYS),
        rejected: items.filter((item) => item.rejectedBy !== null),
        unassigned: items.filter((item) => item.ownerName === null), 
    };
}