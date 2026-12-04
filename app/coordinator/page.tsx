import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { 
    getChaseQueue,
    OVERDUE_DAYS,
    QUEUE_FILTERS,
    type QueueFilter,
} from "@/lib/coordinator-queue";
import { CASE_STATUS_LABELS, formatDate } from "@/lib/labels";

export const metadata: Metadata = {
    title: "Coordinator Queue | Careloop Tracker",
    description: "Chase list of overdue, rejected, and unassigned cases."
};

const FILTER_INFO: Record<QueueFilter, { label: string; empty: string }> = {
    overdue: {
        label: "Overdue",
        empty: `No overdue cases. Every open case is within ${OVERDUE_DAYS} days of its result.`,
    },
    rejected: {
        label: "Rejected referrals",
        empty: "No cases with a rejected referral",
    },
    unassigned: {
        label: "Unassigned",
        empty: "No unassigned cases. Every open case has an owner."
    },
};

export default async function CoordinatorQueuePage(props: {
    searchParams: Promise<{ filter?: string }>;
}) {
    const session = await auth();
    if (!session?.user?.id) {
        redirect("/login");
    }
    if (session.user.role !== "coordinator") {
        redirect("/cases");
    }

    const { filter } = await props.searchParams;
    const active: QueueFilter = QUEUE_FILTERS.includes(filter as QueueFilter)
        ? (filter as QueueFilter)
        : "overdue";

    const queue = await getChaseQueue();
    const items = queue[active];

    return (
        <main className="mx-auto max-w-5xl px-4 py-10">
            <h1 className="text-3xl font-bold text-[#1F2933]">Coordinator queue</h1>
            <p className="mb-6 mt-1 text-[#6B7280]">Open cases that need someone to follow up.</p>

            <nav aria-label="Queue filters" className="mb-6">
                <ul className="flex flex-wrap gap-2">
                    {QUEUE_FILTERS.map((f) => {
                        const isActive = f === active;
                        return (
                            <li key={f}>
                                <Link 
                                    href={`/coordinator?filter=${f}`}
                                    aria-current={isActive ? "page" : undefined}
                                    className={`inline-block rounded-md border px-4 py-2 text-sm font-semibold ${
                                     isActive
                                        ? "border-[#0F6B6B] bg-[#0F6B6B] text-white"
                                        : "border-gray-300 bg-white text-[#1F2933] hover:bg-[#E6F2F2]" 
                                }`}
                                >
                                    {FILTER_INFO[f].label} ({queue[f].length})
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            <section aria-labelledby="queue-heading">
                <h2 id="queue-heading" className="sr-only">
                    {FILTER_INFO[active].label} cases 
                </h2>
                {items.length === 0 ? (
                    <p   className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-[#6B7280]">
                        {FILTER_INFO[active].empty}
                    </p>
                ) : ( 
                    <ul className="space-y-3">
                        {items.map((item) => (
                            <li key={item.id}>
                                <Link 
                                    href={`/cases/${item.id}`}
                                    className="block rounded-lg border border-gray-200 bg-white p-4 hover:border-[#0F6B6B]">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <p className="text-lg font-semibold text-[#1F2933]">{item.patientCode}</p>
                                            <p className="mt-1 text-sm text-[#6B7280]">
                                                Owner: {item.ownerName ?? "Unassigned"}
                                            </p>
                                        </div>
                                        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-[#0F6B6B]">
                                            {CASE_STATUS_LABELS[item.status]}
                                        </span>
                                    </div>
                                    <p className="mt-3 text-sm text-[#6B7280]">
                                        Result issued {formatDate(item.resultIssuedAt)} · {item.daysSinceResult} days ago
                                        {item.rejectedBy ? ` · Rejected by ${item.rejectedBy}` : ""}
                                    </p>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    );
}