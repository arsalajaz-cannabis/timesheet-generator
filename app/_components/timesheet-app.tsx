"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { daysInMonth, formatHours, isWeekend, MONTHS, periodKey, todayIso } from "@/lib/dates";
import { fillStd634 } from "@/lib/fill-pdf";
import { LEAVE_BY_ID, LEAVE_GROUPS } from "@/lib/leave-types";
import {
  deleteTimesheet,
  listTimesheets,
  loadProfile,
  loadTimesheet,
  saveProfile,
  saveTimesheet,
} from "@/lib/storage";
import { describeEntries, totals } from "@/lib/summary";
import type { Profile, SemiMonthly, Timesheet } from "@/lib/types";
import { Calendar } from "./calendar";
import { Dialog } from "./dialog";
import { EntryList } from "./entry-list";
import { isProfileComplete, ProfileCard } from "./profile-card";
import { SignatureDialog } from "./signature-dialog";
import { SummaryPanel } from "./summary-panel";
import { Button, Card, cx, Field, Icon, Input, Segmented, Select, Textarea } from "./ui";

function initialState() {
  const now = new Date();
  const today = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  return { today, profile: loadProfile(), sheet: loadTimesheet(today.year, today.month) };
}

export default function TimesheetApp() {
  const [init] = useState(initialState);
  const today = init.today;
  const [profile, setProfile] = useState<Profile>(init.profile);
  const [sheet, setSheet] = useState<Timesheet>(init.sheet);

  const [selection, setSelection] = useState<Set<number>>(new Set());
  const [skipWeekends, setSkipWeekends] = useState(true);
  const [typeId, setTypeId] = useState("VA");
  const [hours, setHours] = useState<number>(init.profile.defaultHours || 8);

  const [pdf, setPdf] = useState<{ url: string; snapshot: string } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [signatureOpen, setSignatureOpen] = useState(false);

  // Persist automatically
  useEffect(() => saveProfile(profile), [profile]);
  useEffect(() => saveTimesheet(sheet), [sheet]);

  // Revoke stale blob URLs
  const pdfUrlRef = useRef<string | null>(null);
  useEffect(() => {
    const prev = pdfUrlRef.current;
    pdfUrlRef.current = pdf?.url ?? null;
    if (prev && prev !== pdf?.url) URL.revokeObjectURL(prev);
  }, [pdf]);

  const snapshot = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { updatedAt, ...rest } = sheet;
    return JSON.stringify({ profile, sheet: rest });
  }, [profile, sheet]);
  const stale = pdf !== null && pdf.snapshot !== snapshot;

  const update = (patch: Partial<Timesheet>) => setSheet((s) => ({ ...s, ...patch, updatedAt: Date.now() }));

  function goToPeriod(year: number, month: number) {
    setSheet(loadTimesheet(year, month));
    setSelection(new Set());
    setPdf(null);
    setError(null);
  }

  /** Signing also dates the form today, unless a date was already chosen. */
  function setSigned(signed: boolean) {
    setSheet((s) => ({
      ...s,
      signed,
      signDate: signed && !s.signDate ? todayIso() : s.signDate,
      updatedAt: Date.now(),
    }));
  }

  function shiftMonth(delta: number) {
    const idx = sheet.year * 12 + (sheet.month - 1) + delta;
    goToPeriod(Math.floor(idx / 12), (idx % 12) + 1);
  }

  function addEntries() {
    if (!selection.size || !(hours > 0)) return;
    const days = [...selection];
    update({
      entries: [
        ...sheet.entries.filter((e) => !(e.typeId === typeId && selection.has(e.day))),
        ...days.map((day) => ({ day, typeId, hours })),
      ].sort((a, b) => a.day - b.day),
    });
    setSelection(new Set());
  }

  function selectAllWeekdays() {
    const s = new Set<number>();
    for (let d = 1; d <= daysInMonth(sheet.year, sheet.month); d++) {
      if (!isWeekend(sheet.year, sheet.month, d)) s.add(d);
    }
    setSelection(s);
  }

  async function generate() {
    setGenerating(true);
    setError(null);
    try {
      const bytes = await fillStd634(profile, sheet);
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      setPdf({ url, snapshot });
      setPreviewOpen(true);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Something went wrong while filling the PDF.");
    } finally {
      setGenerating(false);
    }
  }

  const fileName = (() => {
    const clean = (s: string) => s.replace(/[\\/:*?"<>|]+/g, "").trim();
    const position = clean(profile.positionNumber) || "STD634";
    const period = `${String(sheet.month).padStart(2, "0")}.${sheet.year}`;
    const initial = clean(profile.firstName).charAt(0).toUpperCase();
    const name = [initial, clean(profile.lastName)].filter(Boolean).join(" ") || "timesheet";
    return `${position}_${period}_${name}.pdf`;
  })();

  function download() {
    if (!pdf) return;
    const a = document.createElement("a");
    a.href = pdf.url;
    a.download = fileName;
    a.click();
  }

  const selectedType = LEAVE_BY_ID[typeId];
  const hasUnpaid = sheet.entries.some((e) => LEAVE_BY_ID[e.typeId]?.kind === "unpaid");
  const profileReady = isProfileComplete(profile);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center gap-4">
        <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-600 font-mono text-sm font-bold text-white shadow-sm">
          634
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">My Timesheet</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">STD. 634 · Absence and Additional Time Worked Report</p>
        </div>
        <Button onClick={() => setHistoryOpen(true)}>
          <Icon.History /> History
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <ProfileCard profile={profile} onChange={setProfile} />

          {/* Pay period */}
          <Card title="Pay period">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                  <Icon.ChevronLeft />
                </Button>
                <div className="flex items-center gap-2">
                  <Select
                    aria-label="Month"
                    value={sheet.month}
                    onChange={(e) => goToPeriod(sheet.year, Number(e.target.value))}
                    className="w-32 sm:w-36"
                  >
                    {MONTHS.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </Select>
                  <Input
                    aria-label="Year"
                    type="number"
                    value={sheet.year}
                    onChange={(e) => {
                      const y = Number(e.target.value);
                      if (y >= 2000 && y <= 2100) goToPeriod(y, sheet.month);
                    }}
                    className="w-20 tabular-nums sm:w-24"
                  />
                </div>
                <Button variant="ghost" size="sm" onClick={() => shiftMonth(1)} aria-label="Next month">
                  <Icon.ChevronRight />
                </Button>
                {(sheet.year !== today.year || sheet.month !== today.month) && (
                  <Button variant="ghost" size="sm" onClick={() => goToPeriod(today.year, today.month)}>
                    This month
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Semimonthly</span>
                <Segmented<SemiMonthly>
                  label="Semimonthly status"
                  value={sheet.semiMonthly}
                  onChange={(v) => update({ semiMonthly: v })}
                  options={[
                    { value: "none", label: "Full month" },
                    { value: "first", label: "1st half" },
                    { value: "second", label: "2nd half" },
                  ]}
                />
              </div>
            </div>
          </Card>

          {/* Absences */}
          <Card
            title="Absences and additional time"
            description="Select days on the calendar, choose a type and hours, then add."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
              <Field label="Type">
                <Select value={typeId} onChange={(e) => setTypeId(e.target.value)}>
                  {LEAVE_GROUPS.map((g) => (
                    <optgroup key={g.name} label={g.name}>
                      {g.types.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                          {t.code ? ` (${t.code})` : ""}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
              <Field label="Hours per day">
                <Input
                  type="number"
                  min={0.25}
                  max={24}
                  step={0.25}
                  value={Number.isNaN(hours) ? "" : hours}
                  onChange={(e) => setHours(e.target.valueAsNumber)}
                  className="tabular-nums"
                />
              </Field>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[8, 4, 2, 1].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHours(h)}
                  className={cx(
                    "rounded-md px-2 py-0.5 text-xs font-medium tabular-nums transition",
                    hours === h
                      ? "bg-indigo-600 text-white"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700",
                  )}
                >
                  {h}h
                </button>
              ))}
              {selectedType && (
                <span className="ml-auto self-center text-xs text-zinc-500 dark:text-zinc-400">
                  Goes on line 7{selectedType.row}
                  {selectedType.code && <> as “{selectedType.code}”</>}
                </span>
              )}
            </div>

            <div className="mt-5 mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="basis-full sm:basis-auto sm:flex-1">Click a day · drag across days · shift-click to extend</span>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={skipWeekends}
                  onChange={(e) => setSkipWeekends(e.target.checked)}
                  className="size-3.5 accent-indigo-600"
                />
                Skip weekends in ranges
              </label>
              <button type="button" onClick={selectAllWeekdays} className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                All weekdays
              </button>
            </div>

            <Calendar
              year={sheet.year}
              month={sheet.month}
              entries={sheet.entries}
              selection={selection}
              onSelectionChange={setSelection}
              skipWeekends={skipWeekends}
              today={today}
            />

            {/* Action bar */}
            <div
              className={cx(
                "sticky bottom-4 z-10 mt-4 flex items-center gap-3 rounded-xl border px-4 py-3 transition",
                selection.size
                  ? "border-indigo-200 bg-indigo-50/95 shadow-lg backdrop-blur dark:border-indigo-500/30 dark:bg-indigo-950/90"
                  : "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60",
              )}
            >
              <p className="flex-1 text-sm text-zinc-700 dark:text-zinc-300">
                {selection.size ? (
                  <>
                    <span className="font-semibold">{selection.size}</span> day{selection.size > 1 ? "s" : ""} selected
                    {hours > 0 && (
                      <span className="text-zinc-500 dark:text-zinc-400"> · {formatHours(selection.size * hours)} h total</span>
                    )}
                  </>
                ) : (
                  <span className="text-zinc-500 dark:text-zinc-400">No days selected</span>
                )}
              </p>
              {selection.size > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setSelection(new Set())}>
                  Clear
                </Button>
              )}
              <Button variant="primary" onClick={addEntries} disabled={!selection.size || !(hours > 0)}>
                <Icon.Plus /> Add {selectedType?.code || "hours"}
              </Button>
            </div>

            <div className="mt-6">
              <EntryList
                entries={sheet.entries}
                month={sheet.month}
                onRemove={(day, id) => update({ entries: sheet.entries.filter((e) => !(e.day === day && e.typeId === id)) })}
                onRemoveType={(id) => update({ entries: sheet.entries.filter((e) => e.typeId !== id) })}
              />
            </div>
          </Card>

          {/* Reason + certification */}
          <Card title="Reason and certification">
            <Field label="8. Reason for absence or extra hours worked">
              <Textarea
                value={sheet.reason}
                onChange={(e) => update({ reason: e.target.value })}
                rows={3}
                placeholder="e.g. Sick leave — caring for child. Overtime for project deadline."
              />
            </Field>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-zinc-400 dark:text-zinc-500">
                For sick leave, give the relationship only — never a diagnosis.
              </p>
              <Button
                size="sm"
                variant="ghost"
                disabled={!sheet.entries.length}
                onClick={() => update({ reason: [sheet.reason.trim(), describeEntries(sheet)].filter(Boolean).join(" ") })}
              >
                <Icon.Sparkles /> Insert summary
              </Button>
            </div>

            {/* 9. Signature */}
            <div className="mt-5 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">9. Employee signature</p>
              {profile.signature ? (
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <div
                    className={cx(
                      "flex h-16 w-60 items-center rounded-lg border bg-white px-3 transition",
                      sheet.signed ? "border-indigo-300 ring-2 ring-indigo-500/20" : "border-zinc-200 opacity-50",
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                    <img src={profile.signature} alt="Your saved signature" className="max-h-12 max-w-full object-contain" />
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">
                      <input
                        type="checkbox"
                        checked={sheet.signed}
                        onChange={(e) => setSigned(e.target.checked)}
                        className="size-4 accent-indigo-600"
                      />
                      Sign this timesheet
                    </label>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setSignatureOpen(true)}>
                        Change
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          if (!confirm("Remove your saved signature from this browser?")) return;
                          setProfile((p) => ({ ...p, signature: "" }));
                          update({ signed: false });
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button onClick={() => setSignatureOpen(true)}>
                    <Icon.Pen /> Add signature
                  </Button>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Draw or type it once. It&apos;s reused for future timesheets.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="9. Date signed by employee" hint={sheet.signed ? undefined : "Leave blank to date it by hand."}>
                <div className="flex gap-2">
                  <Input type="date" value={sheet.signDate} onChange={(e) => update({ signDate: e.target.value })} />
                  <Button onClick={() => update({ signDate: todayIso() })}>Today</Button>
                </div>
              </Field>
              {hasUnpaid && (
                <Field label="6. Pay period is" hint="Qualifying = 11 or more paid days this month.">
                  <Segmented
                    label="Pay period status"
                    value={sheet.payPeriodStatus || "unset"}
                    onChange={(v) => update({ payPeriodStatus: v === "unset" ? "" : v })}
                    options={[
                      { value: "unset", label: "—" },
                      { value: "qualifying", label: "Qualifying" },
                      { value: "nonqualifying", label: "Non-qualifying" },
                    ]}
                  />
                </Field>
              )}
            </div>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <SummaryPanel
            sheet={sheet}
            signed={sheet.signed && Boolean(profile.signature)}
            profileReady={profileReady}
            generating={generating}
            error={error}
            hasPdf={pdf !== null}
            stale={stale}
            onGenerate={generate}
            onPreview={() => setPreviewOpen(true)}
            onDownload={download}
          />
          <p className="mt-4 px-2 text-center text-xs leading-relaxed text-zinc-400 dark:text-zinc-500">
            Everything stays in this browser. The PDF is filled on your device and nothing is uploaded.
          </p>
        </aside>
      </div>

      {/* PDF preview */}
      <Dialog
        open={previewOpen && pdf !== null}
        onClose={() => setPreviewOpen(false)}
        title={fileName}
        className="[--w:64rem]"
        actions={
          pdf && (
            <>
              <a
                href={pdf.url}
                target="_blank"
                rel="noreferrer"
                className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 sm:inline-flex dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <Icon.External width={14} height={14} /> Open in tab
              </a>
              <Button size="sm" variant="primary" onClick={download}>
                <Icon.Download width={14} height={14} /> Download
              </Button>
            </>
          )
        }
      >
        {pdf && <iframe src={pdf.url} title="Filled STD. 634" className="h-[80vh] w-full bg-zinc-100 dark:bg-zinc-950" />}
      </Dialog>

      {/* Mounted only while open so each opening starts with a blank pad */}
      {signatureOpen && (
        <SignatureDialog
          open
          onClose={() => setSignatureOpen(false)}
          defaultName={[profile.firstName, profile.lastName].filter(Boolean).join(" ")}
          onSave={(png) => {
            setProfile((p) => ({ ...p, signature: png }));
            setSigned(true);
          }}
        />
      )}

      {/* History */}
      <HistoryDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        current={sheet}
        onOpen={(t) => {
          goToPeriod(t.year, t.month);
          setHistoryOpen(false);
        }}
        onDelete={(t) => {
          deleteTimesheet(t.year, t.month);
          if (t.year === sheet.year && t.month === sheet.month) goToPeriod(t.year, t.month);
        }}
      />
    </div>
  );
}

function HistoryDialog({
  open,
  onClose,
  current,
  onOpen,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  current: Timesheet;
  onOpen: (t: Timesheet) => void;
  onDelete: (t: Timesheet) => void;
}) {
  const [version, setVersion] = useState(0);
  // Re-read storage whenever the dialog opens or something is deleted.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sheets = useMemo(() => (open ? listTimesheets() : []), [open, version, current]);

  return (
    <Dialog open={open} onClose={onClose} title="Timesheet history" className="[--w:32rem]">
      {sheets.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No saved timesheets yet. Anything you enter is saved automatically.
        </p>
      ) : (
        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {sheets.map((t) => {
            const tot = totals(t.entries);
            const isCurrent = t.year === current.year && t.month === current.month;
            return (
              <li key={periodKey(t.year, t.month)} className="flex items-center gap-3 px-5 py-3">
                <button type="button" onClick={() => onOpen(t)} className="min-w-0 flex-1 text-left">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">
                    {MONTHS[t.month - 1]} {t.year}
                    {isCurrent && (
                      <span className="ml-2 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                        Open
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    {formatHours(tot.absence + tot.unpaid)} h absence · {formatHours(tot.extra)} h additional
                    {t.updatedAt ? ` · edited ${new Date(t.updatedAt).toLocaleDateString()}` : ""}
                  </p>
                </button>
                <Button
                  size="sm"
                  variant="danger"
                  aria-label={`Delete ${MONTHS[t.month - 1]} ${t.year}`}
                  onClick={() => {
                    if (confirm(`Delete the ${MONTHS[t.month - 1]} ${t.year} timesheet?`)) {
                      onDelete(t);
                      setVersion((v) => v + 1);
                    }
                  }}
                >
                  <Icon.Trash width={14} height={14} />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
