import { periodKey } from "./dates";
import { EMPTY_PROFILE, emptyTimesheet, type Profile, type Timesheet } from "./types";

const PROFILE_KEY = "std634:profile";
const SHEET_PREFIX = "std634:sheet:";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function loadProfile(): Profile {
  return { ...EMPTY_PROFILE, ...read<Partial<Profile>>(PROFILE_KEY) };
}

export function saveProfile(p: Profile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
}

export function loadTimesheet(year: number, month: number): Timesheet {
  const saved = read<Partial<Timesheet>>(SHEET_PREFIX + periodKey(year, month));
  return { ...emptyTimesheet(year, month), ...saved, year, month };
}

export function saveTimesheet(t: Timesheet) {
  const key = SHEET_PREFIX + periodKey(t.year, t.month);
  const isBlank = t.entries.length === 0 && !t.reason && !t.signDate && !t.signed && t.semiMonthly === "none";
  if (isBlank) localStorage.removeItem(key);
  else localStorage.setItem(key, JSON.stringify(t));
}

export function deleteTimesheet(year: number, month: number) {
  localStorage.removeItem(SHEET_PREFIX + periodKey(year, month));
}

export function listTimesheets(): Timesheet[] {
  const out: Timesheet[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(SHEET_PREFIX)) continue;
    const t = read<Timesheet>(key);
    if (t) out.push(t);
  }
  return out.sort((a, b) => b.year - a.year || b.month - a.month);
}
