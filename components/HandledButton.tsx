"use client";

import { useFormStatus } from "react-dom";
import { setHandled } from "@/app/actions";

function Submit({ handled, compact }: { handled: boolean; compact?: boolean }) {
  const { pending } = useFormStatus();
  const label = handled ? "Reopen" : "Mark handled";
  return (
    <button
      type="submit"
      className={`btn ${handled ? "btn-secondary" : "btn-primary"} ${compact ? "btn-sm" : ""}`}
      disabled={pending}
      aria-busy={pending}
    >
      {pending ? "Saving..." : label}
    </button>
  );
}

/** Toggles a lead between handled and open. `handled` is the lead's current state. */
export function HandledButton({ id, handled, compact }: { id: string; handled: boolean; compact?: boolean }) {
  return (
    <form action={setHandled}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="handled" value={handled ? "false" : "true"} />
      <Submit handled={handled} compact={compact} />
    </form>
  );
}
