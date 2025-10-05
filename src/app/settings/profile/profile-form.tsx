// src/app/settings/profile/profile-form.tsx
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ProfileForm({
  defaultName,
  email,
  onSave,
}: {
  defaultName: string;
  email: string;
  onSave: (fd: FormData) => Promise<void>;
}) {
  const [name, setName] = React.useState(defaultName);
  const pendingRef = React.useRef(false);

  return (
    <form
      action={async (fd) => {
        pendingRef.current = true;
        await onSave(fd);
        pendingRef.current = false;
      }}
      className="space-y-3"
    >
      <div>
        <label className="block text-sm font-medium mb-1">Full name</label>
        <Input name="full_name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Email</label>
        <Input value={email} disabled />
      </div>

      <div className="pt-1">
        <Button type="submit" disabled={!name.trim()}>Save changes</Button>
      </div>
    </form>
  );
}
