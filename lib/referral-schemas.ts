import { z } from "zod";

export const ReferralInputSchema = z.object({
  toUserId: z.string().trim().min(1, "Choose a clinician."),
  notes: z
    .string()
    .trim()
    .max(500, "Referral notes are too long.")
    .optional()
    .transform((value) => value || null),
});

export type ReferralFormState = {
  errors?: {
    toUserId?: string[];
    notes?: string[];
  };
  message?: string | null;
  success?: string | null;
};
