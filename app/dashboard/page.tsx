import type { Metadata } from "next";
import { requireUser } from "@/lib/current-user";
import { getDashboardMetrics } from "@/lib/dashboard";
import CaseStatusBadge from "@/components/CaseStatusBadge";
import type { CaseStatus } from "@/lib/types";

export const  metadata: Metadata = {
    title: 'Dashboard',
    description: 'Coordinator summary of time to notification, referral completion, and delay reasons.',
};

export default async function DashboardPage() {
    const user = await requireUser();

    if (user.role !== 'coordinator') {
        return (
            <main className="mx-auto max-w-5xl px-4 py-10">
                <h1 className="mb-2 text-3xl font-bold text-[#1F2933]">Dashboard</h1>
                <p className="text-[#6B7280]">Only coordinators can view the dashboard.</p>
            </main>
        );
    }

    const m = await getDashboardMetrics();

    return (
        <main className="mx-auto max-w-5xl px-4 py-10">
            <h1 className="mb-2 text-3xl font-bold text-[#1F2933]">Dashboard</h1>
            <p className="mb-8 text-[#6B7280]">Summary of all {m.totalCases} cases.</p>

            <section aria-labelledby="key-heading" className="mb-8">
                <h2 id="key-heading" className="sr-only">Key numbers</h2>
                <dl className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-gray-200 bg-white p-6">
                        <dt className="text-sm text-[#6B7280]">Average time to notification</dt>
                        <dd className="text-3xl font-bold text-[#0F6B6B]">
                            {m.avgDaysToNotification === null ? '-' : `${m.avgDaysToNotification} days`}
                        </dd>
                        <dd className="mt-1 text-sm text[#6B7280]">From result issued to case opened</dd>
                    </div>
                    <div className="rounded-lg border border-gray-200 bg-white p-6">
                        <dt className="text-sm text-[#6B7280]">Referral completion</dt>
                        <dd className="text-3xl font-bold text-[#6B7280]">
                            {m.referralCompletionRate === null ? '-': `${m.referralCompletionRate}%`}
                        </dd>
                        <dd className="mt-1 text-sm text-[#6B7280]">
                            {m.referralAccepted} of {m.referralTotal} referrals accepted.
                        </dd>
                    </div>
                </dl>
            </section>

            <section aria-labelledby="delay-heading" className="mb-8 rounded-lg border border-gray-200 bg-white p-6">
                <h2 id="delay-heading" className="mb-4 text-xl font-bold text-[#1F2933]">Delay Reasons</h2>
                <ul className="space-y-2">
                    {m.delayReasons.map((reason) => (
                        <li key={reason.label} className="flex justify-between border-b border-gray-200 pb-2 last:border-b-0">
                            <span className="text-[#1F2933]">{reason.label}</span>
                            <span className="font-bold text-[#1F2933]">{reason.count}</span>
                        </li>
                    ))}
                </ul>
            </section>

            <section aria-labelledby="status-heading" className="rounded-lg border border-gray-200 bg-white p-6">
                <h2 id="status-heading" className="mb-4 text-xl font-bold text-[#1F2933]">Cases by status</h2>
                <ul className="space-y-2">
                    {m.statusCounts.map((s) => (
                        <li key={s.status} className="flex items-center justify-between border-b border-gray-200 pb-2 last:border-b-0">
                            <CaseStatusBadge status={s.status as CaseStatus} />
                            <span className="font-bold text-[#1F2933]">{s.count}</span>
                        </li>
                    ))}
                </ul>
            </section>
        </main>
    );
}