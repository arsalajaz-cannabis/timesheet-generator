import { isoToUs, formatHours } from "./dates";
import { LEAVE_BY_ID, type Row } from "./leave-types";
import { buildGrid } from "./summary";
import type { Profile, Timesheet } from "./types";

const PDF_URL = "/std_634.pdf";
const P = "topmostSubform[0].Page1[0].";

/**
 * Open area of the section 9 "EMPLOYEE SIGNATURE" row, in PDF points (origin bottom-left).
 * Measured from the rendered form: the row runs between rules at y≈125 and y≈151, the label
 * occupies x≈34–100 near the top, and the DATE column starts at x≈457.
 */
const EMPLOYEE_SIGNATURE_BOX = { x: 106, y: 127, width: 340, height: 20 };

let templateCache: Promise<ArrayBuffer> | null = null;

function loadTemplate() {
  templateCache ??= fetch(PDF_URL).then((r) => {
    if (!r.ok) throw new Error(`Could not load ${PDF_URL} (${r.status})`);
    return r.arrayBuffer();
  });
  return templateCache;
}

/** Field holding the hours (top line) of a day cell. */
function hoursField(row: Row, day: number) {
  return `Date7${row}_${day}[0]`;
}

/** Field holding the leave code (bottom line) of a day cell. Rows H and I use oddly named fields. */
function codeField(row: Row, day: number) {
  if (row === "H") return `TextField9[${32 - day}]`;
  if (row === "I") return `TextField9[${64 - day}]`;
  return `Code7${row}_${day}[0]`;
}

/**
 * Fill the official STD. 634 with the given profile + timesheet and return the PDF bytes.
 *
 * The source form is AES-256 encrypted with an owner password and a blank user password;
 * its permissions allow form filling. We decrypt it in-memory, fill the AcroForm fields,
 * and save an unencrypted copy that keeps every field (including signatures) editable.
 */
export async function fillStd634(profile: Profile, sheet: Timesheet): Promise<Uint8Array> {
  const lib = await import("@cantoo/pdf-lib");
  const { PDFDocument, PDFName, StandardFonts } = lib;

  const doc = await PDFDocument.load(await loadTemplate(), { password: "" });
  removeEncryptionLeftovers(doc, lib);

  // The form carries a Reader "usage rights" signature (/Perms /UR3). Any change invalidates it
  // and Acrobat then warns that the document was modified, so drop it.
  doc.catalog.delete(PDFName.of("Perms"));

  const form = doc.getForm();

  const text = (name: string, value: string | number) => {
    const v = String(value ?? "").trim();
    if (!v) return;
    const field = form.getTextField(P + name);
    field.setText(v);
  };
  const check = (name: string) => form.getCheckBox(P + name).check();

  // 1. Pay period
  text("Month[0]", String(sheet.month).padStart(2, "0"));
  text("Year[0]", String(sheet.year));
  if (sheet.semiMonthly === "first") check("SMS1st[0]");
  if (sheet.semiMonthly === "second") check("SMS2nd[0]");

  // Header boxes
  text("TimeBase[0]", profile.timeBase);
  text("WWG[0]", profile.wwg);
  text("CBID[0]", profile.cbid);
  if (profile.altWorkweek === "4/10/40") check("AWWS41040[0]");
  if (profile.altWorkweek === "9/8/80") check("AWWS9880[0]");

  // 2–4. Employee
  text("FirstName[0]", profile.firstName);
  text("MiddleName[0]", profile.middleName);
  text("LastName[0]", profile.lastName);
  text("EmpID[0]", profile.employeeId);
  text("PosNum[0]", profile.positionNumber);

  // 5–6. Checkboxes for every leave type used
  const usedTypes = new Set(sheet.entries.filter((e) => e.hours > 0).map((e) => e.typeId));
  for (const id of usedTypes) {
    const box = LEAVE_BY_ID[id]?.checkbox;
    if (box) check(`${box}[0]`);
  }
  const hasUnpaid = [...usedTypes].some((id) => LEAVE_BY_ID[id]?.kind === "unpaid");
  if (hasUnpaid && sheet.payPeriodStatus === "qualifying") check("QualPP[0]");
  if (hasUnpaid && sheet.payPeriodStatus === "nonqualifying") check("NonQualPP[0]");

  // 7. Day grid + totals
  const grid = buildGrid(sheet.entries);
  for (const [row, { cells, total }] of Object.entries(grid) as [Row, (typeof grid)[Row]][]) {
    for (const [day, cell] of cells) {
      text(hoursField(row, day), formatHours(cell.hours));
      if (cell.codes.length) text(codeField(row, day), cell.codes.join("/"));
    }
    if (total > 0) text(`Date7${row}_Total[0]`, formatHours(total));
  }

  // 8. Reason
  text("Reason[0]", sheet.reason);

  // 9. Employee signature date (signature itself is left for the employee)
  if (sheet.signDate) text("EmpDateSign[0]", isoToUs(sheet.signDate));
  if (sheet.signed && profile.signature) {
    const png = await doc.embedPng(profile.signature);
    const box = EMPLOYEE_SIGNATURE_BOX;
    const scale = Math.min(box.width / png.width, box.height / png.height);
    // Sit on the signature line, left-aligned, like a hand signature would.
    doc.getPage(0).drawImage(png, { x: box.x, y: box.y, width: png.width * scale, height: png.height * scale });
  }

  const helvetica = await doc.embedFont(StandardFonts.Helvetica);
  form.updateFieldAppearances(helvetica);

  // A classic xref table is the most broadly compatible output (Acrobat, Preview, pdf.js…).
  return doc.save({ useObjectStreams: false });
}

type PdfLib = typeof import("@cantoo/pdf-lib");

/**
 * After decrypting, several objects from the source file's original structure are still in the
 * document and pdf-lib would write them back verbatim:
 *  - its cross-reference streams (kept as raw "invalid" objects), still saying "/Encrypt … /Prev …"
 *  - the /Encrypt dictionary itself, whose /O /U hashes get mangled by the decryption pass
 *  - the /Linearized header, which describes the *original* file's byte layout
 * Acrobat validates these and fails with "There was a problem reading this document (114)".
 */
function removeEncryptionLeftovers(doc: Awaited<ReturnType<PdfLib["PDFDocument"]["load"]>>, lib: PdfLib) {
  const { PDFName, PDFDict, PDFRawStream, PDFRef, PDFInvalidObject } = lib;
  const ctx = doc.context;

  const encrypt = ctx.trailerInfo.Encrypt;
  if (encrypt instanceof PDFRef) ctx.delete(encrypt);
  ctx.trailerInfo.Encrypt = undefined;
  ctx.trailerInfo.ID = undefined;

  const decoder = new TextDecoder("latin1");
  const rawText = (obj: { sizeInBytes(): number; copyBytesInto(b: Uint8Array, o: number): number }) => {
    const buf = new Uint8Array(obj.sizeInBytes());
    obj.copyBytesInto(buf, 0);
    return decoder.decode(buf.subarray(0, 1024));
  };
  const isLeftover = (obj: unknown) => {
    if (obj instanceof PDFRawStream) return obj.dict.get(PDFName.of("Type")) === PDFName.of("XRef");
    if (obj instanceof PDFInvalidObject) return /\/Type\s*\/XRef\b|\/Filter\s*\/Standard\b|\/Linearized\b/.test(rawText(obj));
    if (obj instanceof PDFDict) {
      return (
        obj.has(PDFName.of("Linearized")) ||
        (obj.get(PDFName.of("Filter")) === PDFName.of("Standard") && obj.has(PDFName.of("O")) && obj.has(PDFName.of("U")))
      );
    }
    return false;
  };
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (isLeftover(obj)) ctx.delete(ref);
  }
}
