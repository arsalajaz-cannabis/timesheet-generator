"use client";

import { compactDays, formatHours, MONTHS_SHORT } from "@/lib/dates";
import { KIND_STYLES, LEAVE_BY_ID } from "@/lib/leave-types";
import { groupByType } from "@/lib/summary";
import type { Entry } from "@/lib/types";
import { Button, cx, Icon } from "./ui";

export function EntryList({
  entries,
  month,
  onRemove,
  onRemoveType,
}: {
  entries: Entry[];
  month: number;
  onRemove: (day: number, typeId: string) => void;
  onRemoveType: (typeId: string) => void;
}) {
  const groups = groupByType(entries);

  if (groups.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-center dark:border-zinc-700">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">No absences or additional hours recorded.</p>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Nothing to report this month? You can still generate the form as-is.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
      {groups.map((g) => {
        const t = LEAVE_BY_ID[g.typeId];
        if (!t) return null;
        const byDay = new Map(entries.filter((e) => e.typeId === g.typeId).map((e) => [e.day, e.hours]));
        return (
          <li key={g.typeId} className="px-4 py-3">
            <div className="flex items-start gap-3">
              <span className={cx("mt-1.5 size-2.5 shrink-0 rounded-full", KIND_STYLES[t.kind].dot)} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{t.label}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Line 7{t.row}
                    {t.code && ` · ${t.code}`}
                  </p>
                </div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {MONTHS_SHORT[month - 1]} {compactDays(g.days)} · {g.days.length} day{g.days.length > 1 ? "s" : ""}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {g.days.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1 rounded-md bg-zinc-100 py-0.5 pl-2 pr-1 text-xs tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {d}
                      <span className="text-zinc-400">·</span>
                      {formatHours(byDay.get(d) ?? 0)}h
                      <button
                        type="button"
                        onClick={() => onRemove(d, g.typeId)}
                        className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
                        aria-label={`Remove ${t.label} on day ${d}`}
                      >
                        <Icon.X width={12} height={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <p className="text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
                  {formatHours(g.hours)}
                  <span className="ml-0.5 text-xs font-normal text-zinc-500">h</span>
                </p>
                <Button size="sm" variant="danger" onClick={() => onRemoveType(g.typeId)} aria-label={`Remove all ${t.label}`}>
                  <Icon.Trash width={14} height={14} />
                </Button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
