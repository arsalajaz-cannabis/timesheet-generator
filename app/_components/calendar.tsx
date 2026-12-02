"use client";

import { useEffect, useRef } from "react";
import { daysInMonth, formatHours, isWeekend, weekday } from "@/lib/dates";
import { KIND_STYLES, LEAVE_BY_ID } from "@/lib/leave-types";
import type { Entry } from "@/lib/types";
import { cx } from "./ui";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface DragState {
  anchor: number;
  base: Set<number>;
  adding: boolean;
}

export function Calendar({
  year,
  month,
  entries,
  selection,
  onSelectionChange,
  skipWeekends,
  today,
}: {
  year: number;
  month: number;
  entries: Entry[];
  selection: Set<number>;
  onSelectionChange: (s: Set<number>) => void;
  skipWeekends: boolean;
  today: { year: number; month: number; day: number };
}) {
  const total = daysInMonth(year, month);
  const lead = weekday(year, month, 1);
  const drag = useRef<DragState | null>(null);
  const lastClicked = useRef<number | null>(null);

  // Keep latest values reachable from the window listeners without re-binding them.
  const latest = useRef({ selection, onSelectionChange, skipWeekends, year, month });
  useEffect(() => {
    latest.current = { selection, onSelectionChange, skipWeekends, year, month };
  });

  const byDay = new Map<number, Entry[]>();
  for (const e of entries) {
    if (!byDay.has(e.day)) byDay.set(e.day, []);
    byDay.get(e.day)!.push(e);
  }

  function rangeDays(from: number, to: number) {
    const { skipWeekends, year, month } = latest.current;
    const [lo, hi] = from < to ? [from, to] : [to, from];
    const out: number[] = [];
    for (let d = lo; d <= hi; d++) {
      if (d === from || !skipWeekends || !isWeekend(year, month, d)) out.push(d);
    }
    return out;
  }

  function applyDrag(current: number) {
    const s = drag.current;
    if (!s) return;
    const next = new Set(s.base);
    for (const d of rangeDays(s.anchor, current)) {
      if (s.adding) next.add(d);
      else next.delete(d);
    }
    latest.current.onSelectionChange(next);
  }

  useEffect(() => {
    function onMove(e: PointerEvent) {
      if (!drag.current) return;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-day]");
      const day = el ? Number(el.dataset.day) : NaN;
      if (day) applyDrag(day);
    }
    function onUp() {
      if (drag.current) lastClicked.current = drag.current.anchor;
      drag.current = null;
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onPointerDown(day: number, e: React.PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    if (e.shiftKey && lastClicked.current != null) {
      const next = new Set(selection);
      for (const d of rangeDays(lastClicked.current, day)) next.add(d);
      onSelectionChange(next);
      lastClicked.current = day;
      return;
    }
    drag.current = { anchor: day, base: new Set(selection), adding: !selection.has(day) };
    applyDrag(day);
  }

  function onKeyboardToggle(day: number) {
    const next = new Set(selection);
    if (next.has(day)) next.delete(day);
    else next.add(day);
    onSelectionChange(next);
    lastClicked.current = day;
  }

  const isThisMonth = today.year === year && today.month === month;

  return (
    <div className="select-none">
      <div className="grid grid-cols-7 gap-1.5 pb-1.5">
        {WEEKDAYS.map((w, i) => (
          <div
            key={w}
            className={cx(
              "text-center text-[11px] font-medium uppercase tracking-wide",
              i === 0 || i === 6 ? "text-zinc-400 dark:text-zinc-600" : "text-zinc-500 dark:text-zinc-400",
            )}
          >
            {w}
          </div>
        ))}
      </div>
      <div className="grid touch-none grid-cols-7 gap-1.5" role="group" aria-label="Days of the month">
        {Array.from({ length: lead }, (_, i) => (
          <div key={`lead-${i}`} />
        ))}
        {Array.from({ length: total }, (_, i) => {
          const day = i + 1;
          const selected = selection.has(day);
          const weekend = isWeekend(year, month, day);
          const dayEntries = byDay.get(day) ?? [];
          const isToday = isThisMonth && today.day === day;
          return (
            <button
              key={day}
              type="button"
              data-day={day}
              aria-pressed={selected}
              aria-label={`${day}${dayEntries.length ? `, ${dayEntries.length} entr${dayEntries.length > 1 ? "ies" : "y"}` : ""}`}
              onPointerDown={(e) => onPointerDown(day, e)}
              onClick={(e) => {
                if (e.detail === 0) onKeyboardToggle(day); // keyboard activation only
              }}
              className={cx(
                "group relative flex min-h-14 flex-col items-stretch rounded-lg border p-1 text-left transition outline-none focus-visible:ring-3 focus-visible:ring-indigo-500/40 sm:min-h-[4.5rem] sm:p-1.5",
                selected
                  ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500 dark:border-indigo-400 dark:bg-indigo-500/15 dark:ring-indigo-400"
                  : weekend
                    ? "border-transparent bg-zinc-50 hover:border-zinc-300 dark:bg-zinc-950/60 dark:hover:border-zinc-700"
                    : "border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600",
              )}
            >
              <span
                className={cx(
                  "flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                  isToday && "bg-indigo-600 text-white",
                  !isToday && selected && "text-indigo-700 dark:text-indigo-200",
                  !isToday && !selected && (weekend ? "text-zinc-400 dark:text-zinc-600" : "text-zinc-700 dark:text-zinc-300"),
                )}
              >
                {day}
              </span>
              <span className="mt-auto flex flex-col gap-0.5">
                {dayEntries.slice(0, 2).map((e) => {
                  const t = LEAVE_BY_ID[e.typeId];
                  if (!t) return null;
                  return (
                    <span
                      key={e.typeId}
                      className={cx(
                        "truncate rounded px-1 text-[10px] font-semibold leading-4 tabular-nums sm:text-[11px]",
                        KIND_STYLES[t.kind].chip,
                      )}
                      title={`${t.label} · ${formatHours(e.hours)} h`}
                    >
                      {t.code || "HRS"} {formatHours(e.hours)}
                    </span>
                  );
                })}
                {dayEntries.length > 2 && (
                  <span className="text-[10px] font-medium text-zinc-500">+{dayEntries.length - 2} more</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
