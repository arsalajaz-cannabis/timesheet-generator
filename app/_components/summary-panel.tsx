"use client";

import { formatHours, MONTHS } from "@/lib/dates";
import { LEAVE_BY_ID, type Row } from "@/lib/leave-types";
import { buildGrid, totals } from "@/lib/summary";
import type { Timesheet } from "@/lib/types";
import { Button, Card, cx, Icon } from "./ui";

const ROW_LABELS: Record<Row, string> = {
  A: "Hours to be paid",
  B: "Sick",
  C: "Bereavement",
  D: "Vacation",
  E: "Annual leave",
  F: "Other leave",
  G: "Dock (DK)",
  H: "Straight time",
  I: "Premium time",
};

export function SummaryPanel({
  sheet,
  signed,
  profileReady,
  generating,
  error,
  hasPdf,
  stale,
  onGenerate,
  onPreview,
  onDownload,
}: {
  sheet: Timesheet;
  signed: boolean;
  profileReady: boolean;
  generating: boolean;
  error: string | null;
  hasPdf: boolean;
  stale: boolean;
  onGenerate: () => void;
  onPreview: () => void;
  onDownload: () => void;
}) {
  const t = totals(sheet.entries);
  const grid = buildGrid(sheet.entries);
  const rows = (Object.keys(grid) as Row[]).filter((r) => grid[r].total > 0);
  const boxes = [
    ...new Set(sheet.entries.map((e) => LEAVE_BY_ID[e.typeId]).filter((x) => x?.checkbox).map((x) => x!.label)),
  ];

  return (
    <Card>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {MONTHS[sheet.month - 1]} {sheet.year}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Stat label="Absence hours" value={t.absence + t.unpaid} accent="text-sky-600 dark:text-sky-400" />
        <Stat label="Additional hours" value={t.extra} accent="text-amber-600 dark:text-amber-400" />
      </div>
      {t.unpaid > 0 && (
        <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">Includes {formatHours(t.unpaid)} h without pay.</p>
      )}
      {t.worked > 0 && (
        <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
          Plus {formatHours(t.worked)} h to be paid (line 7A).
        </p>
      )}

      <div className="mt-5 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">What goes on the form</p>
        {rows.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Name, ID and pay period only.</p>
        ) : (
          <dl className="mt-2 space-y-1.5 text-sm">
            {rows.map((r) => (
              <div key={r} className="flex items-center justify-between gap-2">
                <dt className="text-zinc-600 dark:text-zinc-300">
                  <span className="mr-1.5 inline-block w-7 font-mono text-xs text-zinc-400">7{r}</span>
                  {ROW_LABELS[r]}
                </dt>
                <dd className="font-medium tabular-nums">{formatHours(grid[r].total)} h</dd>
              </div>
            ))}
          </dl>
        )}
        <p
          className={cx(
            "mt-3 flex items-center gap-1.5 text-sm",
            signed ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-500 dark:text-zinc-400",
          )}
        >
          <Icon.Pen width={14} height={14} />
          {signed ? "Signed" : "Not signed. You can sign the printout by hand."}
        </p>
        {boxes.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {boxes.map((b) => (
              <li
                key={b}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-1.5 py-0.5 text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
              >
                <Icon.Check width={12} height={12} className="text-indigo-500" />
                {b}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 space-y-2">
        {!profileReady && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            Add your name and employee ID above before generating.
          </p>
        )}
        <Button variant="primary" size="lg" className="w-full" onClick={onGenerate} disabled={generating || !profileReady}>
          <Icon.File width={18} height={18} />
          {generating ? "Generating…" : hasPdf && !stale ? "Regenerate PDF" : "Generate PDF"}
        </Button>
        {hasPdf && (
          <div className={cx("grid grid-cols-2 gap-2", stale && "opacity-60")}>
            <Button onClick={onPreview}>Preview</Button>
            <Button onClick={onDownload}>
              <Icon.Download /> Download
            </Button>
          </div>
        )}
        {hasPdf && stale && (
          <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">You&apos;ve made changes since the last PDF.</p>
        )}
        {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      </div>
    </Card>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="rounded-xl bg-zinc-50 px-3 py-3 dark:bg-zinc-950/60">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className={cx("mt-0.5 text-3xl font-semibold tabular-nums tracking-tight", accent)}>{formatHours(value)}</p>
    </div>
  );
}
