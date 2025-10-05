// src/app/onboarding/form.tsx
"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Check, Loader2 } from "lucide-react";

export default function OnboardingForm({
  action,
  next,
}: {
  action: (formData: FormData) => Promise<void>;
  next: string;
}) {
  const [name, setName] = React.useState("");
  const [touched, setTouched] = React.useState(false);

  const valid = name.trim().length >= 2;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />

      {/* Floating label input */}
      <div className="group relative">
        <input
          id="full_name"
          name="full_name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setTouched(true)}
          placeholder=" "
          className="peer w-full rounded-lg border bg-background/70 px-3 py-3 outline-none transition focus:ring-2 focus:ring-foreground/20"
          required
          autoFocus
        />
        <label
          htmlFor="full_name"
          className="pointer-events-none absolute left-3 top-2.5 z-10 origin-left -translate-y-1.5 scale-90 bg-background px-1 text-xs text-muted-foreground transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-focus:top-2.5 peer-focus:-translate-y-1.5 peer-focus:scale-90"
        >
          Your name
        </label>

        {/* Right icon */}
        <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
          {valid ? <Check className="h-4 w-4 text-emerald-600" /> : null}
        </div>

        {/* Hint / error */}
        <div className="mt-1 text-xs text-muted-foreground">
          Use your real name (e.g., <span className="italic">Junaed Saimon</span>).
        </div>
        {!valid && touched && (
          <div className="text-xs text-red-600">Please enter at least 2 characters.</div>
        )}
      </div>

      <SubmitButton disabled={!valid} />
    </form>
  );
}

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="group relative inline-flex items-center justify-center gap-2 rounded-lg border border-transparent bg-foreground px-4 py-2 text-sm font-medium text-background transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {/* shine */}
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
        <span className="absolute -inset-1 translate-x-[-120%] bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition group-hover:translate-x-[120%] group-hover:opacity-100" />
      </span>
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Saving…
        </>
      ) : (
        <>Continue</>
      )}
    </button>
  );
}
