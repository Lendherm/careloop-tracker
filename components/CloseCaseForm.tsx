'use client';

import { useActionState } from "react";
import { closeCase, type CloseCaseState } from "@/lib/actions/cases";

const initialState: CloseCaseState = { message: null, errors: {} };

export default function CloseCaseForm({ caseId }: {caseId: string }) {
    const closeCaseWithId = closeCase.bind(null, caseId);
    const [state, formAction, isPending] = useActionState(closeCaseWithId, initialState);
    const errors = state.errors ?? {};

    return (
        <form action={formAction} className="space-y-3" noValidate>
            <label htmlFor="closureNote" className="blockl font-semibold text=[#1F2933]">
                Closure Note
            </label>
            <p id="closureNote-hint" className="text-sm text-[#6B7280]">
                Explain why the case is being closed (for example, &quot;Patient treated at City Clinic&quot;).
            </p>
            <textarea
                id="closureNote"
                name="closureNote"
                rows={3}
                defaultValue={state.closureNote ?? ''}
                aria-describedby="closureNote-hint closureNote-error"
                aria-invalid={Boolean(errors.closureNote)}
                className="w-full rounded-md border border-[#6B7280] bg-white px-3 py-2 text-[#1F2933] focus:border-[#0F6B6B] focus:outline-none focus:ring-2 focus:ring-[#0G6B6B]"
            />
            <div id="closureNote-error" aria-live="polite" aria-atomic="true">
                {errors.closureNote?.map((error) => (
                    <p key={error} className="mt-1 text-sm text-red-700">{error}</p>
                ))}
            </div>

            <div aria-live="polite" aria-atomic="true">
                {state.message ? <p className="font-semibold text-red-700">{state.message}</p> : null}
            </div>

            <button 
                type="submit"
                disabled={isPending}
                className="rounded-md bg-[#0F6B6B] px-5 py-2 font-semibold text-white hover:bg-[#0c5a5a] disabled:cursor-not-allowed disabled:opacity-60"
            >
                {isPending ? 'Closing...' : 'Close case'}
            </button>    
        </form>
    )
}