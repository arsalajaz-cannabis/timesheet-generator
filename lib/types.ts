export type AltWorkweek = "none" | "4/10/40" | "9/8/80";
export type SemiMonthly = "none" | "first" | "second";

export interface Profile {
  firstName: string;
  middleName: string;
  lastName: string;
  employeeId: string;
  positionNumber: string;
  timeBase: string;
  wwg: string;
  cbid: string;
  altWorkweek: AltWorkweek;
  defaultHours: number;
  /** Saved signature as a trimmed, transparent PNG data URL ("" if none). */
  signature: string;
}

export interface Entry {
  day: number;
  typeId: string;
  hours: number;
}

export interface Timesheet {
  year: number;
  /** 1–12 */
  month: number;
  semiMonthly: SemiMonthly;
  entries: Entry[];
  reason: string;
  /** "", "qualifying" or "nonqualifying" — only used with absences without pay */
  payPeriodStatus: "" | "qualifying" | "nonqualifying";
  /** ISO date (yyyy-mm-dd) or "" */
  signDate: string;
  /** Stamp the saved signature into section 9 of this timesheet. */
  signed: boolean;
  updatedAt: number;
}

export const EMPTY_PROFILE: Profile = {
  firstName: "",
  middleName: "",
  lastName: "",
  employeeId: "",
  positionNumber: "",
  timeBase: "",
  wwg: "",
  cbid: "",
  altWorkweek: "none",
  defaultHours: 8,
  signature: "",
};

export function emptyTimesheet(year: number, month: number): Timesheet {
  return {
    year,
    month,
    semiMonthly: "none",
    entries: [],
    reason: "",
    payPeriodStatus: "",
    signDate: "",
    signed: false,
    updatedAt: 0,
  };
}
