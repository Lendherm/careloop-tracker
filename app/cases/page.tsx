import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import CasesListClient from "@/components/CasesListClient";
import type { Role } from "@/lib/types";

export default async function CasesPage() {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) {
    redirect("/login");
  }

  const role = session.user.role as Role;
  const isCoordinator = role === "coordinator";

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-[#1F2933]">Cases</h1>
          <p className="mt-1 text-[#6B7280]">
            {isCoordinator
              ? "All cases across the pathway."
              : "Cases you own."}
          </p>
        </div>
        {isCoordinator ? (
          <Link
            href="/coordinator"
            className="rounded-md border border[#0F6B6B] px-4 py-2 text-sm font-medium text-[#0F6B6B] hover:bg-[#E6F2F2]"
          >
            Coordinator Queue
          </Link>
        ): null }
        
        <Link
          href="/cases/new"
          className="rounded-md bg-[#0F6B6B] px-4 py-2 text-sm font-medium text-white hover:bg-[#0c5a5a]"
        >
          Create case
        </Link>
      </div>

      <CasesListClient isCoordinator={isCoordinator} />
    </main>
  );
}
