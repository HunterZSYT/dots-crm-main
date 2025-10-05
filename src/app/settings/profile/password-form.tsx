// src/app/settings/profile/password-form.tsx
"use client";

import * as React from "react";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";

type Result = { success?: string; error?: string };

export default function PasswordForm({
  action,
}: {
  action: (prev: Result | undefined, formData: FormData) => Promise<Result>;
}) {
  const initialState: Result = {};
  const [state, formAction, pending] = useActionState(action, initialState);

  const [pw, setPw] = React.useState("");
  const [pw2, setPw2] = React.useState("");
  const [show1, setShow1] = React.useState(false);
  const [show2, setShow2] = React.useState(false);

  const match = pw.length >= 6 && pw === pw2;

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium mb-1">New password</label>
          <div className="relative">
            <Input
              type={show1 ? "text" : "password"}
              name="new_password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              minLength={6}
              required
              className="pr-10"
            />
            <button
              type="button"
              aria-label={show1 ? "Hide password" : "Show password"}
              onClick={() => setShow1((s) => !s)}
              className="absolute inset-y-0 right-2 inline-flex items-center justify-center rounded p-1 text-muted-foreground hover:bg-muted"
            >
              {show1 ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Confirm new password</label>
          <div className="relative">
            <Input
              type={show2 ? "text" : "password"}
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
              minLength={6}
              required
              className="pr-10"
            />
            <button
              type="button"
              aria-label={show2 ? "Hide password" : "Show password"}
              onClick={() => setShow2((s) => !s)}
              className="absolute inset-y-0 right-2 inline-flex items-center justify-center rounded p-1 text-muted-foreground hover:bg-muted"
            >
              {show2 ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {!match && (pw || pw2) ? (
        <div className="text-xs text-amber-600">
          Passwords must match and be at least 6 characters.
        </div>
      ) : null}

      {state.error ? (
        <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </div>
      ) : null}

      {state.success ? (
        <div className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </div>
      ) : null}

      <Button type="submit" disabled={!match || pending} aria-busy={pending}>
        {pending ? "Updating…" : "Update password"}
      </Button>
      <div className="text-xs text-muted-foreground">Minimum 6 characters.</div>
    </form>
  );
}
