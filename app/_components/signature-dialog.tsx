"use client";

import { useEffect, useRef, useState } from "react";
import { signatureFont } from "../fonts";
import { Dialog } from "./dialog";
import { Button, cx, Input, Segmented } from "./ui";

type Mode = "draw" | "type";
type Point = { x: number; y: number };

const INKS = [
  { name: "Blue", value: "#1d3ab8" },
  { name: "Black", value: "#18181b" },
];

/** Crop a canvas to its non-transparent pixels (plus a little padding) and return a PNG data URL. */
function trimToPng(source: HTMLCanvasElement, pad = 6): string | null {
  const ctx = source.getContext("2d")!;
  const { width, height } = source;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const out = document.createElement("canvas");
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext("2d")!.drawImage(source, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}

export function SignatureDialog({
  open,
  onClose,
  onSave,
  defaultName,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (pngDataUrl: string) => void;
  defaultName: string;
}) {
  const [mode, setMode] = useState<Mode>("draw");
  const [ink, setInk] = useState(INKS[0].value);
  const [typed, setTyped] = useState(defaultName);
  const [hasStrokes, setHasStrokes] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const drawing = useRef(false);

  /** Size the canvas backing store to its CSS box × devicePixelRatio and repaint. */
  function redraw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const pts of strokes.current) {
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, 1.4, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      // Smooth the polyline with quadratic curves through segment midpoints.
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  }

  useEffect(() => {
    if (open && mode === "draw") requestAnimationFrame(redraw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, ink]);

  function point(e: React.PointerEvent<HTMLCanvasElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    strokes.current.push([point(e)]);
    setHasStrokes(true);
    redraw();
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    const r = e.currentTarget.getBoundingClientRect();
    const stroke = strokes.current[strokes.current.length - 1];
    for (const ev of events) stroke.push({ x: ev.clientX - r.left, y: ev.clientY - r.top });
    redraw();
  }

  function endStroke() {
    drawing.current = false;
  }

  async function renderTyped(): Promise<string | null> {
    const name = typed.trim();
    if (!name) return null;
    const family = signatureFont.style.fontFamily;
    const size = 96;
    await document.fonts.load(`${size}px ${family}`, name);
    const canvas = document.createElement("canvas");
    const measure = canvas.getContext("2d")!;
    measure.font = `${size}px ${family}`;
    canvas.width = Math.ceil(measure.measureText(name).width + size);
    canvas.height = Math.ceil(size * 1.8);
    const ctx = canvas.getContext("2d")!;
    ctx.font = `${size}px ${family}`;
    ctx.fillStyle = ink;
    ctx.textBaseline = "middle";
    ctx.fillText(name, size / 2, canvas.height / 2);
    return trimToPng(canvas);
  }

  async function save() {
    const png = mode === "draw" ? (canvasRef.current && trimToPng(canvasRef.current)) : await renderTyped();
    if (png) {
      onSave(png);
      onClose();
    }
  }

  const canSave = mode === "draw" ? hasStrokes : typed.trim().length > 0;

  return (
    <Dialog open={open} onClose={onClose} title="Your signature" className="[--w:38rem]">
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented<Mode>
            label="Signature method"
            value={mode}
            onChange={setMode}
            options={[
              { value: "draw", label: "Draw" },
              { value: "type", label: "Type" },
            ]}
          />
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Ink colour">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Ink</span>
            {INKS.map((i) => (
              <button
                key={i.value}
                type="button"
                role="radio"
                aria-checked={ink === i.value}
                aria-label={i.name}
                title={i.name}
                onClick={() => setInk(i.value)}
                className={cx(
                  "size-6 rounded-full border-2 transition",
                  ink === i.value ? "border-indigo-500 ring-2 ring-indigo-500/30" : "border-white dark:border-zinc-900",
                )}
                style={{ backgroundColor: i.value }}
              />
            ))}
          </div>
        </div>

        {mode === "draw" ? (
          <div>
            <div className="relative overflow-hidden rounded-xl border border-zinc-300 bg-white dark:border-zinc-700">
              <canvas
                ref={canvasRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endStroke}
                onPointerCancel={endStroke}
                className="block h-48 w-full cursor-crosshair touch-none"
                aria-label="Signature drawing area"
              />
              <div className="pointer-events-none absolute inset-x-6 bottom-12 border-b border-dashed border-zinc-300" />
              <span className="pointer-events-none absolute bottom-6 left-6 text-xs text-zinc-400">Sign above the line</span>
            </div>
            <div className="mt-2 flex justify-end">
              <Button
                size="sm"
                variant="ghost"
                disabled={!hasStrokes}
                onClick={() => {
                  strokes.current = [];
                  setHasStrokes(false);
                  redraw();
                }}
              >
                Clear
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Your full name" aria-label="Name to sign" />
            <div className="flex h-36 items-center overflow-hidden rounded-xl border border-zinc-300 bg-white px-6 dark:border-zinc-700">
              <span className="truncate text-6xl leading-normal" style={{ fontFamily: signatureFont.style.fontFamily, color: ink }}>
                {typed || " "}
              </span>
            </div>
          </div>
        )}

        <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          Saved only in this browser and added to section 9 of timesheets you choose to sign. This is an image of your
          signature, not a certificate-based digital signature. Check your department accepts it.
        </p>

        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={!canSave}>
            Save signature
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
