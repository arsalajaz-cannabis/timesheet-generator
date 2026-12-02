export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));

export function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

/** 0 = Sunday */
export function weekday(year: number, month: number, day: number) {
  return new Date(year, month - 1, day).getDay();
}

export function isWeekend(year: number, month: number, day: number) {
  const d = weekday(year, month, day);
  return d === 0 || d === 6;
}

/** [1,2,3,5,7,8] → "1–3, 5, 7–8" */
export function compactDays(days: number[]) {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  const parts: string[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(i === j ? `${sorted[i]}` : `${sorted[i]}–${sorted[j]}`);
    i = j + 1;
  }
  return parts.join(", ");
}

export function formatHours(h: number) {
  return Number.isInteger(h) ? String(h) : String(Math.round(h * 100) / 100);
}

export function periodKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "2026-11-30" → "11/30/2026" */
export function isoToUs(iso: string) {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${m}/${d}/${y}` : "";
}
