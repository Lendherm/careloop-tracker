import { prisma } from "@/lib/prisma";
import { stat } from "fs";
import { La_Belle_Aurore } from "next/font/google";

const DAY_MS = 24 * 60 * 60 * 1000;
const OVERDUE_DAYS = 14;

export interface DashboardMetrics {
    totalCases: number;
    statusCounts: { status: string; count: number }[];
    avgDaysToNotification: number | null;
    referralTotal: number;
    referralAccepted: number;
    referralCompletionRate: number | null;
    delayReasons: { label: string; count: number }[];
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
    const [cases, referrals] = await Promise.all([
        prisma.case.findMany({
            select: { status: true, resultIssuedAt: true, createdAt: true, ownerId: true },
        }),
        prisma.referral.findMany({ select: { status: true } }), 
    ]);

    const statuses = ['open', 'in_progress', 'referred', 'treated', 'closed'];
    const statusCounts = statuses.map((status) => ({
        status, 
        count: cases.filter((c) => c.status === status).length,
    }));

    const notificationDays = cases.map((c) =>
        Math.max(0, (c.createdAt.getTime() - c.resultIssuedAt.getTime()) / DAY_MS)
    );

    const avgDaysToNotification = 
        notificationDays.length > 0
            ? Math.round((notificationDays.reduce((a, b) => a + b, 0) / notificationDays.length) * 10) / 10
            : null;

    const activeReferrals = referrals.filter((r) => r.status !=='cancelled');
    const referralAccepted = activeReferrals.filter((r) => r.status === 'accepted').length;
    const referralCompletionRate = 
        activeReferrals.length > 0 ? Math.round((referralAccepted / activeReferrals.length) *100) : null;
    
    const now = Date.now();
    const stillOpen = cases.filter((c) => c.status !== 'closed' && c.status !== 'treated');

    const delayReasons = [
        {
            label: `Overdue (open more than ${OVERDUE_DAYS} days after result)`,
            count: stillOpen.filter((c) => now -c.resultIssuedAt.getTime() > OVERDUE_DAYS * DAY_MS).length,
        },
        { label: 'Unassigned (no owner)', count: stillOpen.filter((c) => !c.ownerId).length },
        { label: 'Rejected referrals', count: referrals.filter((r) => r.status === 'rejected').length },
        { label: 'Pending referrals (waiting for answer)', count: referrals.filter((r) => r.status === 'pending').length },
    ];

    return {
        totalCases: cases.length,
        statusCounts,
        avgDaysToNotification,
        referralTotal: activeReferrals.length,
        referralAccepted,
        referralCompletionRate,
        delayReasons,
    };
}