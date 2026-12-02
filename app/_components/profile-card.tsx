"use client";

import { useState } from "react";
import type { AltWorkweek, Profile } from "@/lib/types";
import { Button, Card, Field, Icon, Input, Select } from "./ui";

export function isProfileComplete(p: Profile) {
  return Boolean(p.firstName.trim() && p.lastName.trim() && p.employeeId.trim());
}

export function ProfileCard({ profile, onChange }: { profile: Profile; onChange: (p: Profile) => void }) {
  const [open, setOpen] = useState(() => !isProfileComplete(profile));
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => onChange({ ...profile, [key]: value });

  if (!open) {
    const name = [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(" ");
    const meta = [
      profile.employeeId && `ID ${profile.employeeId}`,
      profile.positionNumber && `Position ${profile.positionNumber}`,
      profile.timeBase && profile.timeBase,
      profile.altWorkweek !== "none" && profile.altWorkweek,
    ].filter(Boolean);
    return (
      <Card>
        <div className="flex items-center gap-4">
          <div className="flex size-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Icon.User width={18} height={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-zinc-900 dark:text-zinc-50">{name}</p>
            <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">{meta.join(" · ")}</p>
          </div>
          <Button size="sm" onClick={() => setOpen(true)}>
            Edit
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card
      title="Employee information"
      description="Saved in this browser and reused every pay period."
      action={
        isProfileComplete(profile) ? (
          <Button size="sm" variant="primary" onClick={() => setOpen(false)}>
            <Icon.Check /> Done
          </Button>
        ) : null
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
        <Field label="First name" className="sm:col-span-2">
          <Input value={profile.firstName} onChange={(e) => set("firstName", e.target.value)} autoComplete="given-name" />
        </Field>
        <Field label="Middle name" className="sm:col-span-2">
          <Input value={profile.middleName} onChange={(e) => set("middleName", e.target.value)} autoComplete="additional-name" />
        </Field>
        <Field label="Last name" className="sm:col-span-2">
          <Input value={profile.lastName} onChange={(e) => set("lastName", e.target.value)} autoComplete="family-name" />
        </Field>
        <Field label="Employee ID" className="sm:col-span-3">
          <Input value={profile.employeeId} onChange={(e) => set("employeeId", e.target.value)} />
        </Field>
        <Field label="Position number" className="sm:col-span-3">
          <Input
            value={profile.positionNumber}
            onChange={(e) => set("positionNumber", e.target.value)}
            placeholder="000-000-0000-000"
          />
        </Field>
        <Field label="Time base" className="sm:col-span-2">
          <Input value={profile.timeBase} onChange={(e) => set("timeBase", e.target.value)} placeholder="Full time" />
        </Field>
        <Field label="WWG" className="sm:col-span-2">
          <Input value={profile.wwg} onChange={(e) => set("wwg", e.target.value)} placeholder="2" />
        </Field>
        <Field label="CB/ID" className="sm:col-span-2">
          <Input value={profile.cbid} onChange={(e) => set("cbid", e.target.value)} placeholder="R01" />
        </Field>
        <Field label="Alternate workweek schedule" className="sm:col-span-3">
          <Select value={profile.altWorkweek} onChange={(e) => set("altWorkweek", e.target.value as AltWorkweek)}>
            <option value="none">None</option>
            <option value="4/10/40">4/10/40</option>
            <option value="9/8/80">9/8/80</option>
          </Select>
        </Field>
        <Field label="Default hours per day" hint="Pre-filled when you add leave." className="sm:col-span-3">
          <Input
            type="number"
            min={0.25}
            max={24}
            step={0.25}
            value={profile.defaultHours}
            onChange={(e) => set("defaultHours", Number(e.target.value))}
          />
        </Field>
      </div>
    </Card>
  );
}
