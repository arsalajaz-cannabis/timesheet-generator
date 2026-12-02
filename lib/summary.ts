import { compactDays, formatHours, MONTHS_SHORT } from "./dates";
import { LEAVE_BY_ID, LEAVE_TYPES, type Row } from "./leave-types";
import type { Entry, Timesheet } from "./types";

export interface Cell {
  hours: number;
  codes: string[];
}

export type Grid = Record<Row, { cells: Map<number, Cell>; total: number }>;

const ROWS: Row[] = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];

/** Collapse entries into the 7A–7I grid exactly as it will appear on the form. */
export function buildGrid(entries: Entry[]): Grid {
  const grid = Object.fromEntries(
    ROWS.map((r) => [r, { cells: new Map<number, Cell>(), total: 0 }]),
  ) as Grid;

  for (const e of entries) {
    const type = LEAVE_BY_ID[e.typeId];
    if (!type || !(e.hours > 0)) continue;
    const row = grid[type.row];
    const cell = row.cells.get(e.day) ?? { hours: 0, codes: [] };
    cell.hours += e.hours;
    if (type.code && !cell.codes.includes(type.code)) cell.codes.push(type.code);
    row.cells.set(e.day, cell);
    row.total += e.hours;
  }
  return grid;
}

export function totals(entries: Entry[]) {
  let absence = 0;
  let unpaid = 0;
  let extra = 0;
  let worked = 0;
  for (const e of entries) {
    const kind = LEAVE_BY_ID[e.typeId]?.kind;
    if (kind === "absence") absence += e.hours;
    else if (kind === "unpaid") unpaid += e.hours;
    else if (kind === "extra") extra += e.hours;
    else if (kind === "worked") worked += e.hours;
  }
  return { absence, unpaid, extra, worked };
}

export interface TypeGroup {
  typeId: string;
  days: number[];
  hours: number;
}

/** Entries grouped by leave type, in the order the types are defined. */
export function groupByType(entries: Entry[]): TypeGroup[] {
  const map = new Map<string, TypeGroup>();
  for (const e of entries) {
    const g = map.get(e.typeId) ?? { typeId: e.typeId, days: [], hours: 0 };
    g.days.push(e.day);
    g.hours += e.hours;
    map.set(e.typeId, g);
  }
  const order = LEAVE_TYPES.map((t) => t.id);
  return [...map.values()]
    .map((g) => ({ ...g, days: g.days.sort((a, b) => a - b) }))
    .sort((a, b) => order.indexOf(a.typeId) - order.indexOf(b.typeId));
}

/** e.g. "Vacation: Nov 5–7 (24 hrs). Sick leave (self): Nov 20 (4 hrs)." */
export function describeEntries(sheet: Timesheet) {
  const mon = MONTHS_SHORT[sheet.month - 1];
  return groupByType(sheet.entries)
    .map((g) => {
      const t = LEAVE_BY_ID[g.typeId];
      return `${t?.label ?? g.typeId}: ${mon} ${compactDays(g.days)} (${formatHours(g.hours)} hrs).`;
    })
    .join(" ");
}
