"use client";

import dynamic from "next/dynamic";

// The app reads localStorage and today's date, so render it on the client only.
const TimesheetApp = dynamic(() => import("./timesheet-app"), {
  ssr: false,
  loading: () => (
    <div className="mx-auto w-full max-w-6xl animate-pulse px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-8 flex items-center gap-4">
        <div className="size-11 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
        <div className="space-y-2">
          <div className="h-5 w-40 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-3 w-72 rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <div className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          <div className="h-[32rem] rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        </div>
        <div className="h-80 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
      </div>
    </div>
  ),
});

export function TimesheetLoader() {
  return <TimesheetApp />;
}
