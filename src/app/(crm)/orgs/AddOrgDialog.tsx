// src/app/(crm)/orgs/AddOrgDialog.tsx
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

// If you plan to expose a status picker, keep these imports.
// For now we keep status "new" by default.
import { STATUS_VALUES, LeadStatus } from "./status";

/* ---------------- schema ---------------- */
const schema = z.object({
  name: z.string().min(2, "Name is too short"),
  sector: z.string().optional().transform((v) => v ?? ""),
  website: z
    .string()
    .optional()
    .transform((v) => (v ?? "").trim()),
  city: z.string().optional().transform((v) => v ?? ""),
  country: z.string().optional().transform((v) => v ?? ""),
  status: z.enum(STATUS_VALUES).default("new"),
});
type FormValues = z.infer<typeof schema>;

/* -------------- helpers -------------- */
function normalizeWebsite(raw?: string) {
  const v = (raw ?? "").trim();
  if (!v) return null;
  // if starts with protocol, accept; otherwise prefix https://
  if (/^https?:\/\//i.test(v)) return v;
  // if user pasted something like "www.example.com" or "example.com/path"
  return `https://${v}`;
}
function toNullable(v?: string) {
  const s = (v ?? "").trim();
  return s ? s : null;
}

/* -------------- component -------------- */
export default function AddOrgDialog() {
  const router = useRouter();
  const supabase = createClient();

  const form = useForm<FormValues>({
    resolver: zodResolver<FormValues>(schema),
    defaultValues: {
      name: "",
      sector: "",
      website: "",
      city: "",
      country: "",
      status: "new" as LeadStatus,
    },
  });

  const [open, setOpen] = React.useState(false);

  async function onSubmit(values: FormValues) {
    const { error } = await supabase.from("organizations").insert({
      name: values.name.trim(),
      sector: toNullable(values.sector),
      website: normalizeWebsite(values.website),
      city: toNullable(values.city),
      country: toNullable(values.country),
      status: values.status, // stays "new" unless you add a Select later
    });
    if (error) return alert(error.message);
    form.reset();
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Add entry</Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add organization</DialogTitle>
          <DialogDescription>Create a new lead / org entry.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
          {/* Name */}
          <div>
            <label className="block text-sm mb-1">Name</label>
            <Input
              {...form.register("name")}
              placeholder="Organization name"
              autoFocus
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-600 mt-1">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          {/* Website */}
          <div>
            <label className="block text-sm mb-1">Website</label>
            <Input
              {...form.register("website")}
              inputMode="url"
              placeholder="https://example.com"
            />
          </div>

          {/* City */}
          <div>
            <label className="block text-sm mb-1">City</label>
            <Input
              {...form.register("city")}
              placeholder="e.g. New York"
            />
          </div>

          {/* Country */}
          <div>
            <label className="block text-sm mb-1">Country</label>
            <Input
              {...form.register("country")}
              placeholder="e.g. United States of America"
            />
          </div>

          {/* Sector */}
          <div>
            <label className="block text-sm mb-1">Sector</label>
            <Input
              {...form.register("sector")}
              placeholder="e.g. Software"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
