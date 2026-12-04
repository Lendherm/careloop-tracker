"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  ReferralInputSchema,
  type ReferralFormState,
} from "@/lib/referral-schemas";

class ReferralActionError extends Error {}

async function getClinicianId() {
  const session = await auth();
  if (session?.user?.role !== "clinician" || !session.user.id) {
    return null;
  }
  return session.user.id;
}

function revalidateReferralViews(caseId: string) {
  revalidatePath(`/cases/${caseId}`);
  revalidatePath("/cases");
}

function actionFailure(error: unknown, context: string): ReferralFormState {
  if (error instanceof ReferralActionError) {
    return { message: error.message };
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  ) {
    return {
      message: "The case changed while you were acting. Refresh and try again.",
    };
  }

  console.error(context, error);
  return { message: "The referral could not be updated. Please try again." };
}

function parseReferralInput(formData: FormData) {
  return ReferralInputSchema.safeParse({
    toUserId: formData.get("toUserId"),
    notes: formData.get("notes") ?? "",
  });
}

export async function createReferral(
  caseId: string,
  _previousState: ReferralFormState,
  formData: FormData
): Promise<ReferralFormState> {
  const userId = await getClinicianId();
  if (!userId) {
    return { message: "Only signed-in clinicians can send referrals." };
  }

  const parsed = parseReferralInput(formData);
  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
      message: "Please correct the highlighted fields.",
    };
  }

  try {
    await prisma.$transaction(
      async (tx) => {
        const caseItem = await tx.case.findUnique({
          where: { id: caseId },
          select: { ownerId: true, status: true },
        });

        if (!caseItem) {
          throw new ReferralActionError("Case not found.");
        }
        if (caseItem.ownerId !== userId) {
          throw new ReferralActionError(
            "Only the case owner can send a referral."
          );
        }
        if (caseItem.status !== "open") {
          throw new ReferralActionError(
            "Referrals can only be sent for open cases."
          );
        }

        const recipient = await tx.user.findFirst({
          where: {
            id: parsed.data.toUserId,
            role: "clinician",
            deactivatedAt: null,
          },
          select: { id: true, name: true },
        });

        if (!recipient || recipient.id === userId) {
          throw new ReferralActionError(
            "Choose an active clinician other than yourself."
          );
        }

        const pendingReferral = await tx.referral.findFirst({
          where: { caseId, status: "pending" },
          select: { id: true },
        });
        if (pendingReferral) {
          throw new ReferralActionError(
            "This case already has a pending referral."
          );
        }

        const updatedCase = await tx.case.updateMany({
          where: { id: caseId, ownerId: userId, status: "open" },
          data: { status: "referred" },
        });
        if (updatedCase.count !== 1) {
          throw new ReferralActionError(
            "The case has changed and a referral could not be sent."
          );
        }

        await tx.referral.create({
          data: {
            caseId,
            fromUserId: userId,
            toUserId: recipient.id,
            notes: parsed.data.notes,
          },
        });

        await tx.timelineEvent.create({
          data: {
            caseId,
            type: "referral_created",
            message: `Referral sent to ${recipient.name}.`,
            createdById: userId,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    revalidateReferralViews(caseId);
    return { success: "Referral sent." };
  } catch (error) {
    return actionFailure(error, "Failed to create referral.");
  }
}

export async function updateReferral(
  referralId: string,
  _previousState: ReferralFormState,
  formData: FormData
): Promise<ReferralFormState> {
  const userId = await getClinicianId();
  if (!userId) {
    return { message: "Only signed-in clinicians can edit referrals." };
  }

  const parsed = parseReferralInput(formData);
  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
      message: "Please correct the highlighted fields.",
    };
  }

  let caseId = "";
  try {
    caseId = await prisma.$transaction(async (tx) => {
      const referral = await tx.referral.findUnique({
        where: { id: referralId },
        select: { caseId: true, fromUserId: true, status: true },
      });

      if (!referral) {
        throw new ReferralActionError("Referral not found.");
      }
      if (referral.fromUserId !== userId) {
        throw new ReferralActionError(
          "Only the sender can edit this referral."
        );
      }
      if (referral.status !== "pending") {
        throw new ReferralActionError("Only pending referrals can be edited.");
      }

      const recipient = await tx.user.findFirst({
        where: {
          id: parsed.data.toUserId,
          role: "clinician",
          deactivatedAt: null,
        },
        select: { id: true, name: true },
      });
      if (!recipient || recipient.id === userId) {
        throw new ReferralActionError(
          "Choose an active clinician other than yourself."
        );
      }

      const updated = await tx.referral.updateMany({
        where: { id: referralId, fromUserId: userId, status: "pending" },
        data: {
          toUserId: recipient.id,
          notes: parsed.data.notes,
        },
      });
      if (updated.count !== 1) {
        throw new ReferralActionError(
          "This referral has already been answered and can no longer be edited."
        );
      }

      await tx.timelineEvent.create({
        data: {
          caseId: referral.caseId,
          type: "referral_updated",
          message: `Pending referral updated for ${recipient.name}.`,
          createdById: userId,
        },
      });

      return referral.caseId;
    });

    revalidateReferralViews(caseId);
    return { success: "Referral updated." };
  } catch (error) {
    return actionFailure(error, "Failed to update referral.");
  }
}

export async function respondToReferral(
  referralId: string,
  decision: "accepted" | "rejected",
  _previousState: ReferralFormState,
  _formData: FormData
): Promise<ReferralFormState> {
  void _previousState;
  void _formData;
  const userId = await getClinicianId();
  if (!userId) {
    return { message: "Only signed-in clinicians can respond to referrals." };
  }

  let caseId = "";
  try {
    caseId = await prisma.$transaction(async (tx) => {
      const referral = await tx.referral.findUnique({
        where: { id: referralId },
        select: {
          caseId: true,
          fromUserId: true,
          toUserId: true,
          status: true,
          fromUser: { select: { name: true } },
          toUser: { select: { name: true } },
          case: { select: { ownerId: true, status: true } },
        },
      });

      if (!referral) {
        throw new ReferralActionError("Referral not found.");
      }
      if (referral.toUserId !== userId) {
        throw new ReferralActionError(
          "Only the receiving clinician can respond to this referral."
        );
      }
      if (referral.status !== "pending") {
        throw new ReferralActionError(
          "This referral has already been answered."
        );
      }

      const updated = await tx.referral.updateMany({
        where: {
          id: referralId,
          toUserId: userId,
          status: "pending",
        },
        data: { status: decision },
      });
      if (updated.count !== 1) {
        throw new ReferralActionError(
          "This referral has already been answered."
        );
      }

      if (decision === "accepted") {
        if (
          !["open", "referred"].includes(referral.case.status) ||
          referral.case.ownerId !== referral.fromUserId
        ) {
          throw new ReferralActionError(
            "The case has changed and this referral can no longer be accepted."
          );
        }

        const transferred = await tx.case.updateMany({
          where: {
            id: referral.caseId,
            ownerId: referral.fromUserId,
            status: { in: ["open", "referred"] },
          },
          data: { ownerId: userId, status: "open" },
        });
        if (transferred.count !== 1) {
          throw new ReferralActionError(
            "The case has changed and this referral can no longer be accepted."
          );
        }
      } else if (referral.case.status === "referred") {
        const reopened = await tx.case.updateMany({
          where: {
            id: referral.caseId,
            ownerId: referral.fromUserId,
            status: "referred",
          },
          data: { status: "open" },
        });
        if (reopened.count !== 1) {
          throw new ReferralActionError(
            "The case has changed and this referral can no longer be rejected."
          );
        }
      }

      await tx.timelineEvent.create({
        data: {
          caseId: referral.caseId,
          type: `referral_${decision}`,
          message:
            decision === "accepted"
              ? `Referral accepted by ${referral.toUser.name}.`
              : `Referral rejected by ${referral.toUser.name}.`,
          createdById: userId,
        },
      });

      return referral.caseId;
    });

    revalidateReferralViews(caseId);
    return {
      success:
        decision === "accepted" ? "Referral accepted." : "Referral rejected.",
    };
  } catch (error) {
    return actionFailure(error, `Failed to ${decision} referral.`);
  }
}

export async function cancelReferral(
  referralId: string,
  _previousState: ReferralFormState,
  _formData: FormData
): Promise<ReferralFormState> {
  void _previousState;
  void _formData;
  const userId = await getClinicianId();
  if (!userId) {
    return { message: "Only signed-in clinicians can cancel referrals." };
  }

  let caseId = "";
  try {
    caseId = await prisma.$transaction(async (tx) => {
      const referral = await tx.referral.findUnique({
        where: { id: referralId },
        select: {
          caseId: true,
          fromUserId: true,
          toUser: { select: { name: true } },
          case: { select: { ownerId: true, status: true } },
        },
      });
      if (!referral) {
        throw new ReferralActionError("Referral not found.");
      }
      if (referral.fromUserId !== userId) {
        throw new ReferralActionError(
          "Only the sender can cancel this referral."
        );
      }

      const updated = await tx.referral.updateMany({
        where: { id: referralId, fromUserId: userId, status: "pending" },
        data: { status: "cancelled" },
      });
      if (updated.count !== 1) {
        throw new ReferralActionError(
          "Only pending referrals can be cancelled."
        );
      }

      if (referral.case.status === "referred") {
        const reopened = await tx.case.updateMany({
          where: {
            id: referral.caseId,
            ownerId: userId,
            status: "referred",
          },
          data: { status: "open" },
        });
        if (reopened.count !== 1) {
          throw new ReferralActionError(
            "The case has changed and this referral can no longer be cancelled."
          );
        }
      }

      await tx.timelineEvent.create({
        data: {
          caseId: referral.caseId,
          type: "referral_cancelled",
          message: `Referral to ${referral.toUser.name} was cancelled.`,
          createdById: userId,
        },
      });

      return referral.caseId;
    });

    revalidateReferralViews(caseId);
    return { success: "Referral cancelled." };
  } catch (error) {
    return actionFailure(error, "Failed to cancel referral.");
  }
}
