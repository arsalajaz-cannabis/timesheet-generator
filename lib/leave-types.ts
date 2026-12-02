/**
 * Maps each kind of absence / extra time to where it lands on STD. 634:
 *  - `row`      → the line in section 7 (7A–7I) the hours go on
 *  - `code`     → the symbol written under the hours in each day cell
 *  - `checkbox` → the box ticked in section 5/6 (field name without prefix)
 */

export type Row = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I";

export type LeaveKind = "absence" | "unpaid" | "extra" | "worked";

export interface LeaveType {
  id: string;
  label: string;
  code: string;
  row: Row;
  checkbox?: string;
  group: string;
  kind: LeaveKind;
}

export const LEAVE_TYPES: LeaveType[] = [
  // Most common
  { id: "VA", label: "Vacation", code: "VA", row: "D", checkbox: "Vac", group: "Common", kind: "absence" },
  { id: "SL_SELF", label: "Sick leave (self)", code: "SL", row: "B", checkbox: "SLSelf", group: "Common", kind: "absence" },
  { id: "SL_FAMILY", label: "Sick leave (family illness)", code: "SL", row: "B", checkbox: "SLFamily", group: "Common", kind: "absence" },
  { id: "AL", label: "Annual leave", code: "AL", row: "E", checkbox: "AL", group: "Common", kind: "absence" },
  { id: "PH", label: "Personal holiday", code: "PH", row: "F", checkbox: "PH", group: "Common", kind: "absence" },
  { id: "CT_USE", label: "Using overtime credits (CTO)", code: "CT", row: "F", checkbox: "CT", group: "Common", kind: "absence" },
  { id: "HC_USE", label: "Using holiday credits", code: "HC", row: "F", checkbox: "HC", group: "Common", kind: "absence" },
  { id: "BL", label: "Bereavement leave", code: "BL", row: "C", checkbox: "BL", group: "Common", kind: "absence" },

  // Other paid absences
  { id: "PT", label: "Professional development day", code: "PT", row: "F", checkbox: "PT", group: "Other paid leave", kind: "absence" },
  { id: "EX_USE", label: "Using excess hours credit", code: "EX", row: "F", checkbox: "EX", group: "Other paid leave", kind: "absence" },
  { id: "EL", label: "Paid educational leave", code: "EL", row: "F", checkbox: "EL", group: "Other paid leave", kind: "absence" },
  { id: "PL", label: "Personal leave", code: "PL", row: "F", checkbox: "PL", group: "Other paid leave", kind: "absence" },
  { id: "LD", label: "Personal leave 2003", code: "LD", row: "F", checkbox: "PL2003", group: "Other paid leave", kind: "absence" },
  { id: "LX", label: "PLP 2020", code: "LX", row: "F", checkbox: "PLP2020", group: "Other paid leave", kind: "absence" },
  { id: "LV", label: "PLP 2012", code: "LV", row: "F", checkbox: "PLP2012", group: "Other paid leave", kind: "absence" },
  { id: "LP", label: "PLP 2010", code: "LP", row: "F", checkbox: "PLP2010", group: "Other paid leave", kind: "absence" },
  { id: "FH", label: "Furlough hours", code: "FH", row: "F", checkbox: "FH", group: "Other paid leave", kind: "absence" },
  { id: "HI", label: "Holiday informal time off", code: "HI", row: "F", checkbox: "HI", group: "Other paid leave", kind: "absence" },
  { id: "PV", label: "Voluntary personal leave", code: "PV", row: "F", checkbox: "PV", group: "Other paid leave", kind: "absence" },
  { id: "PA", label: "PARR", code: "PA", row: "F", checkbox: "PA", group: "Other paid leave", kind: "absence" },
  { id: "MN", label: "Mentoring leave", code: "MN", row: "F", group: "Other paid leave", kind: "absence" },
  { id: "JD", label: "Jury duty", code: "JD", row: "F", checkbox: "JD", group: "Other paid leave", kind: "absence" },
  { id: "SW", label: "Witness", code: "SW", row: "F", checkbox: "SW", group: "Other paid leave", kind: "absence" },
  { id: "ML", label: "Short-term military leave", code: "ML", row: "F", checkbox: "ML", group: "Other paid leave", kind: "absence" },
  { id: "C", label: "Catastrophic leave donations", code: "C", row: "F", checkbox: "C", group: "Other paid leave", kind: "absence" },
  { id: "FM", label: "FMLA", code: "FM", row: "F", checkbox: "FMLA", group: "Other paid leave", kind: "absence" },
  { id: "NDI", label: "Nonindustrial injury", code: "NDI", row: "F", checkbox: "NDI", group: "Other paid leave", kind: "absence" },
  { id: "TD", label: "Temporary disability", code: "TD", row: "F", checkbox: "TD", group: "Other paid leave", kind: "absence" },
  { id: "IDL", label: "Industrial disability leave", code: "IDL", row: "F", checkbox: "IDL", group: "Other paid leave", kind: "absence" },
  { id: "IDL_S", label: "Industrial disability leave w/ supplementation", code: "IDL/S", row: "F", checkbox: "IDL_S", group: "Other paid leave", kind: "absence" },

  // Absence without pay (dock)
  { id: "DK_INF", label: "Informal leave granted (≤ 11 working days)", code: "DK", row: "G", checkbox: "InfLvGranted", group: "Absence without pay", kind: "unpaid" },
  { id: "DK_INF_CSUS", label: "Informal leave granted (≤ 15 working days, CSUS)", code: "DK", row: "G", checkbox: "InfLvGrantedCSUS", group: "Absence without pay", kind: "unpaid" },
  { id: "DK_TEMP", label: "Temporary leave (≤ 30 calendar days)", code: "DK", row: "G", checkbox: "TempLv", group: "Absence without pay", kind: "unpaid" },
  { id: "DK_AWOL", label: "Absence without leave (AWOL)", code: "DK", row: "G", checkbox: "AWOL", group: "Absence without pay", kind: "unpaid" },

  // Extra time worked
  { id: "OT_CT", label: "Overtime worked for CTO — straight time", code: "CT", row: "H", group: "Additional time worked", kind: "extra" },
  { id: "OT_P", label: "Overtime worked for pay — straight time", code: "P", row: "H", group: "Additional time worked", kind: "extra" },
  { id: "OT_HC", label: "Hours worked on a holiday", code: "HC", row: "H", group: "Additional time worked", kind: "extra" },
  { id: "OT_EX", label: "Excess hours (alternate work week)", code: "EX", row: "H", group: "Additional time worked", kind: "extra" },
  { id: "PREM_CT", label: "Overtime worked for CTO — premium time", code: "CT", row: "I", group: "Additional time worked", kind: "extra" },
  { id: "PREM_P", label: "Overtime worked for pay — premium time", code: "P", row: "I", group: "Additional time worked", kind: "extra" },

  // Hourly / intermittent
  { id: "HRLY", label: "Hours to be paid (hourly / intermittent)", code: "", row: "A", group: "Hourly / intermittent", kind: "worked" },
];

export const LEAVE_BY_ID: Record<string, LeaveType> = Object.fromEntries(
  LEAVE_TYPES.map((t) => [t.id, t]),
);

export const LEAVE_GROUPS: { name: string; types: LeaveType[] }[] = Array.from(
  LEAVE_TYPES.reduce((map, t) => {
    if (!map.has(t.group)) map.set(t.group, []);
    map.get(t.group)!.push(t);
    return map;
  }, new Map<string, LeaveType[]>()),
).map(([name, types]) => ({ name, types }));

/** Tailwind classes for the colored code chips, keyed by kind. */
export const KIND_STYLES: Record<LeaveKind, { chip: string; dot: string }> = {
  absence: {
    chip: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200",
    dot: "bg-sky-500",
  },
  unpaid: {
    chip: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200",
    dot: "bg-rose-500",
  },
  extra: {
    chip: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200",
    dot: "bg-amber-500",
  },
  worked: {
    chip: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
    dot: "bg-emerald-500",
  },
};
