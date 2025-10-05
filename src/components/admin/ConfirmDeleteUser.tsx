// src/components/admin/ConfirmDeleteUser.tsx
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useState } from "react";

export default function ConfirmDeleteUser({
  userId,
  email,
  mode = "reassign", // "reassign" | "hard"
  disabled = false,
}: {
  userId: string;
  email?: string | null;
  mode?: "reassign" | "hard";
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="destructive"
          className="h-7 px-2 text-xs"
          disabled={disabled}
        >
          Delete
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete user</DialogTitle>
          <DialogDescription>
            {email ? <span className="font-medium">{email}</span> : "This user"} will be removed.
            <br />
            {mode === "reassign" ? (
              <>
                Their CRM activity will be <span className="font-medium">reassigned</span> to a fallback owner.
              </>
            ) : (
              <>
                Their CRM activity will be <span className="font-medium text-destructive">permanently deleted</span>.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <p className="text-sm">
          Type <span className="font-semibold">DELETE</span> to confirm.
        </p>
        <form method="post" action="/api/admin/delete-user" className="space-y-3">
          <input type="hidden" name="user_id" value={userId} />
          <input type="hidden" name="mode" value={mode} />
          <Input value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={text !== "DELETE"}>
              Confirm delete
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
