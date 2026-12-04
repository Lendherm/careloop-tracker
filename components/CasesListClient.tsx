"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CASE_STATUS_LABELS, ROLE_LABELS, formatDate } from "@/lib/labels";
import type { CaseStatus, Role } from "@/lib/types";

type CaseListItem = {
  id: string;
  patientCode: string;
  resultIssuedAt: string;
  status: CaseStatus;
  ownerName: string | null;
  ownerRole: Role | null;
  updatedAt: string;
  timelineCount: number;
  referralCount: number;
  rejectedReferralCount: number;
};

export default function CasesListClient({
  isCoordinator,
}: {
  isCoordinator: boolean;
}) {
  const [cases, setCases] = useState<CaseListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCases() {
      try {
        const response = await fetch("/api/cases");
        if (!response.ok) {
          throw new Error("Could not load cases.");
        }
        const data = (await response.json()) as CaseListItem[];
        if (!cancelled) {
          setCases(data);
          setError(null);
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load cases. Please refresh and try again.");
          setCases([]);
        }
      }
    }

    void loadCases();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div
        className="rounded-lg border border-red-200 bg-red-50 px-6 py-8 text-center"
        role="alert"
      >
        <p className="font-medium text-red-800">{error}</p>
      </div>
    );
  }

  if (cases === null) {
    return (
      <div
        className="rounded-lg border border-slate-200 bg-white px-6 py-10 text-center text-[#6B7280]"
        aria-busy="true"
        role="status"
      >
        Loading cases…
      </div>
    );
  }

  if (cases.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <p className="text-lg font-medium text-[#1F2933]">No cases yet</p>
        <p className="mt-2 text-sm text-[#6B7280]">
          {isCoordinator
            ? "Create a case from a screening result to start the pathway."
            : "Create a case you own to start tracking follow-up."}
        </p>
        <Link
          href="/cases/new"
          className="mt-6 inline-flex rounded-md bg-[#0F6B6B] px-4 py-2 text-sm font-medium text-white hover:bg-[#0c5a5a]"
        >
          Create first case
        </Link>
      </div>
    );
  }

  const rejectedCases = isCoordinator
    ? cases.filter((item) => item.rejectedReferralCount > 0)
    : [];

  return (
    <>
      {rejectedCases.length > 0 ? (
        <section
          aria-labelledby="rejected-referrals-heading"
          className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-5"
        >
          <h2
            id="rejected-referrals-heading"
            className="text-lg font-semibold text-amber-950"
          >
            Rejected referrals · coordinator follow-up
          </h2>
          <p className="mt-1 text-sm text-amber-900">
            These cases need a coordinator to arrange the next step.
          </p>
          <ul className="mt-4 space-y-2">
            {rejectedCases.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/cases/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-200 bg-white px-4 py-3 text-sm hover:border-amber-400"
                >
                  <span className="font-medium text-[#1F2933]">
                    {item.patientCode}
                  </span>
                  <span className="font-medium text-amber-900">
                    {item.rejectedReferralCount} rejected{" "}
                    {item.rejectedReferralCount === 1
                      ? "referral"
                      : "referrals"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <ul className="space-y-3">
        {cases.map((item) => (
          <li key={item.id}>
            <Link
              href={`/cases/${item.id}`}
              className="block rounded-lg border border-slate-200 bg-white p-4 transition hover:border-[#0F6B6B]/40 hover:shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#1F2933]">
                    {item.patientCode}
                  </h2>
                  <p className="mt-1 text-sm text-[#6B7280]">
                    Owner: {item.ownerName ?? "Unassigned"}
                    {item.ownerRole ? ` · ${ROLE_LABELS[item.ownerRole]}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-[#0F6B6B]">
                  {CASE_STATUS_LABELS[item.status]}
                </span>
              </div>
              <p className="mt-3 text-sm text-[#6B7280]">
                Result issued {formatDate(item.resultIssuedAt)} ·{" "}
                {item.timelineCount} timeline · {item.referralCount} referrals
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
