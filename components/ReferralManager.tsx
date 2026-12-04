"use client";

import { useActionState } from "react";
import {
  cancelReferral,
  createReferral,
  respondToReferral,
  updateReferral,
} from "@/lib/actions/referrals";
import { REFERRAL_STATUS_LABELS, formatDate } from "@/lib/labels";
import type { ReferralFormState } from "@/lib/referral-schemas";
import type { CaseStatus, ReferralStatus, Role } from "@/lib/types";

const initialState: ReferralFormState = {
  message: null,
  success: null,
  errors: {},
};

type ReferralItem = {
  id: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  status: ReferralStatus;
  notes: string | null;
  createdAt: string;
};

type RecipientOption = {
  id: string;
  name: string;
  email: string;
};

type ReferralManagerProps = {
  caseId: string;
  caseOwnerId: string | null;
  caseStatus: CaseStatus;
  currentUserId: string;
  currentUserRole: Role;
  referrals: ReferralItem[];
  recipients: RecipientOption[];
};

function ActionFeedback({ state }: { state: ReferralFormState }) {
  return (
    <>
      {state.message ? (
        <p className="text-sm text-red-600" role="alert">
          {state.message}
        </p>
      ) : null}
      {state.success ? (
        <p className="text-sm text-emerald-700" role="status">
          {state.success}
        </p>
      ) : null}
    </>
  );
}

function CreateReferralForm({
  caseId,
  recipients,
}: {
  caseId: string;
  recipients: RecipientOption[];
}) {
  const [state, formAction, isPending] = useActionState(
    createReferral.bind(null, caseId),
    initialState
  );

  return (
    <form
      action={formAction}
      className="mb-5 space-y-3 rounded-lg border border-slate-200 bg-white p-4"
    >
      <h3 className="font-medium text-[#1F2933]">Send a referral</h3>
      <div>
        <label
          htmlFor="new-referral-to"
          className="mb-2 block text-sm font-medium text-[#1F2933]"
        >
          Receiving clinician
        </label>
        <select
          id="new-referral-to"
          name="toUserId"
          required
          defaultValue=""
          aria-describedby="new-referral-to-error"
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-[#0F6B6B] focus:ring-2"
        >
          <option value="" disabled>
            Choose a clinician
          </option>
          {recipients.map((recipient) => (
            <option key={recipient.id} value={recipient.id}>
              {recipient.name} ({recipient.email})
            </option>
          ))}
        </select>
        <div id="new-referral-to-error" aria-live="polite" aria-atomic="true">
          {state.errors?.toUserId?.map((error) => (
            <p key={error} className="mt-1 text-sm text-red-600">
              {error}
            </p>
          ))}
        </div>
      </div>
      <div>
        <label
          htmlFor="new-referral-notes"
          className="mb-2 block text-sm font-medium text-[#1F2933]"
        >
          Notes (optional)
        </label>
        <textarea
          id="new-referral-notes"
          name="notes"
          rows={3}
          maxLength={500}
          aria-describedby="new-referral-notes-error"
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-[#0F6B6B] focus:ring-2"
        />
        <div
          id="new-referral-notes-error"
          aria-live="polite"
          aria-atomic="true"
        >
          {state.errors?.notes?.map((error) => (
            <p key={error} className="mt-1 text-sm text-red-600">
              {error}
            </p>
          ))}
        </div>
      </div>
      <ActionFeedback state={state} />
      <button
        type="submit"
        disabled={isPending || recipients.length === 0}
        className="rounded-md bg-[#0F6B6B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0c5a5a] disabled:opacity-60"
      >
        {isPending ? "Sending..." : "Send referral"}
      </button>
    </form>
  );
}

function EditReferralForm({
  referral,
  recipients,
}: {
  referral: ReferralItem;
  recipients: RecipientOption[];
}) {
  const [state, formAction, isPending] = useActionState(
    updateReferral.bind(null, referral.id),
    initialState
  );

  return (
    <form action={formAction} className="mt-4 space-y-3">
      <h4 className="text-sm font-semibold text-[#1F2933]">
        Edit pending referral
      </h4>
      <div>
        <label
          htmlFor={`referral-to-${referral.id}`}
          className="mb-2 block text-sm font-medium text-[#1F2933]"
        >
          Receiving clinician
        </label>
        <select
          id={`referral-to-${referral.id}`}
          name="toUserId"
          required
          defaultValue={referral.toUserId}
          aria-describedby={`referral-to-error-${referral.id}`}
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-[#0F6B6B] focus:ring-2"
        >
          {recipients.map((recipient) => (
            <option key={recipient.id} value={recipient.id}>
              {recipient.name} ({recipient.email})
            </option>
          ))}
        </select>
        <div
          id={`referral-to-error-${referral.id}`}
          aria-live="polite"
          aria-atomic="true"
        >
          {state.errors?.toUserId?.map((error) => (
            <p key={error} className="mt-1 text-sm text-red-600">
              {error}
            </p>
          ))}
        </div>
      </div>
      <div>
        <label
          htmlFor={`referral-notes-${referral.id}`}
          className="mb-2 block text-sm font-medium text-[#1F2933]"
        >
          Notes (optional)
        </label>
        <textarea
          id={`referral-notes-${referral.id}`}
          name="notes"
          rows={3}
          maxLength={500}
          defaultValue={referral.notes ?? ""}
          aria-describedby={`referral-notes-error-${referral.id}`}
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-[#0F6B6B] focus:ring-2"
        />
        <div
          id={`referral-notes-error-${referral.id}`}
          aria-live="polite"
          aria-atomic="true"
        >
          {state.errors?.notes?.map((error) => (
            <p key={error} className="mt-1 text-sm text-red-600">
              {error}
            </p>
          ))}
        </div>
      </div>
      <ActionFeedback state={state} />
      <button
        type="submit"
        disabled={isPending || recipients.length === 0}
        className="rounded-md border border-[#0F6B6B] px-3 py-1.5 text-sm font-medium text-[#0F6B6B] hover:bg-teal-50 disabled:opacity-60"
      >
        {isPending ? "Saving..." : "Save referral"}
      </button>
    </form>
  );
}

function ReferralDecisionForm({
  referralId,
  decision,
}: {
  referralId: string;
  decision: "accepted" | "rejected";
}) {
  const [state, formAction, isPending] = useActionState(
    respondToReferral.bind(null, referralId, decision),
    initialState
  );
  const label = decision === "accepted" ? "Accept" : "Reject";

  return (
    <div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={isPending}
          className={
            decision === "accepted"
              ? "rounded-md bg-[#0F6B6B] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#0c5a5a] disabled:opacity-60"
              : "rounded-md border border-[#8B3A2A] px-3 py-1.5 text-sm font-medium text-[#8B3A2A] hover:bg-red-50 disabled:opacity-60"
          }
        >
          {isPending ? "Saving..." : label}
        </button>
      </form>
      <ActionFeedback state={state} />
    </div>
  );
}

function CancelReferralForm({ referralId }: { referralId: string }) {
  const [state, formAction, isPending] = useActionState(
    cancelReferral.bind(null, referralId),
    initialState
  );

  return (
    <div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-[#1F2933] hover:bg-slate-50 disabled:opacity-60"
        >
          {isPending ? "Cancelling..." : "Cancel referral"}
        </button>
      </form>
      <ActionFeedback state={state} />
    </div>
  );
}

function ReferralCard({
  referral,
  currentUserId,
  recipients,
}: {
  referral: ReferralItem;
  currentUserId: string;
  recipients: RecipientOption[];
}) {
  const isPending = referral.status === "pending";
  const isSender = isPending && referral.fromUserId === currentUserId;
  const isRecipient = isPending && referral.toUserId === currentUserId;

  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm font-medium text-[#1F2933]">
        {referral.fromUserName} → {referral.toUserName}
      </p>
      <p className="mt-1 text-xs text-[#6B7280]">
        {REFERRAL_STATUS_LABELS[referral.status]} ·{" "}
        {formatDate(referral.createdAt)}
      </p>
      {referral.notes ? (
        <p className="mt-2 whitespace-pre-wrap text-sm text-[#6B7280]">
          {referral.notes}
        </p>
      ) : null}

      {isSender ? (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <EditReferralForm referral={referral} recipients={recipients} />
          <div className="mt-3">
            <CancelReferralForm referralId={referral.id} />
          </div>
        </div>
      ) : null}

      {isRecipient ? (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <p className="text-sm font-medium text-[#1F2933]">
            Your response is needed.
          </p>
          <div className="flex flex-wrap gap-2">
            <ReferralDecisionForm
              referralId={referral.id}
              decision="accepted"
            />
            <ReferralDecisionForm
              referralId={referral.id}
              decision="rejected"
            />
          </div>
        </div>
      ) : null}
    </li>
  );
}

export default function ReferralManager({
  caseId,
  caseOwnerId,
  caseStatus,
  currentUserId,
  currentUserRole,
  referrals,
  recipients,
}: ReferralManagerProps) {
  const hasPendingReferral = referrals.some(
    (referral) => referral.status === "pending"
  );
  const canSendReferral =
    currentUserRole === "clinician" &&
    caseOwnerId === currentUserId &&
    caseStatus === "open";

  return (
    <section aria-labelledby="referrals-heading" className="mt-8">
      <h2
        id="referrals-heading"
        className="mb-3 text-xl font-semibold text-[#1F2933]"
      >
        Referrals
      </h2>
      {canSendReferral && !hasPendingReferral ? (
        recipients.length > 0 ? (
          <CreateReferralForm caseId={caseId} recipients={recipients} />
        ) : (
          <p className="mb-5 rounded-lg border border-dashed border-slate-300 bg-white px-4 py-5 text-sm text-[#6B7280]">
            No active clinicians are available to receive a referral.
          </p>
        )
      ) : null}
      {canSendReferral && hasPendingReferral ? (
        <p className="mb-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-[#6B7280]">
          This case already has a pending referral. You can edit or cancel it
          below.
        </p>
      ) : null}
      {referrals.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-6 text-sm text-[#6B7280]">
          No referrals on this case yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {referrals.map((referral) => (
            <ReferralCard
              key={referral.id}
              referral={referral}
              currentUserId={currentUserId}
              recipients={recipients}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
