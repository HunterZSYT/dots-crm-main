// src/app/settings/profile/danger-zone.tsx
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function DangerZone({
  onDelete,
}: {
  onDelete: () => Promise<void>;
}) {
  const [confirm, setConfirm] = React.useState("");

  return (
    <form
      action={onDelete}
      className="space-y-3"
      onSubmit={(e) => {
        if (confirm !== "DELETE") {
          e.preventDefault();
          alert('Type "DELETE" to confirm.');
        }
      }}
    >
      <p className="text-sm">
        Deleting your account removes your user and profile. This action cannot be undone.
      </p>
      <div>
        <label className="block text-sm mb-1">
          Type <span className="font-semibold">DELETE</span> to confirm
        </label>
        <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <Button type="submit" variant="destructive" disabled={confirm !== "DELETE"}>
        Delete account
      </Button>
    </form>
  );
}
