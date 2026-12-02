"use client";

import { useEffect, useState } from "react";

function formatJamWIB(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function formatTanggalWIB(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

// Menampilkan tanggal dan jam berjalan WIB sebagai tampilan (pencatatan absen tetap memakai waktu server)
export function LiveClock({
  initialTanggal,
  initialJam,
}: {
  initialTanggal: string;
  initialJam: string;
}) {
  const [tanggal, setTanggal] = useState(initialTanggal);
  const [jam, setJam] = useState(initialJam);

  useEffect(() => {
    const intervalId = setInterval(() => {
      const now = new Date();
      setTanggal(formatTanggalWIB(now));
      setJam(formatJamWIB(now));
    }, 1000);

    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-left sm:text-right">
      <p className="text-xs font-medium text-blue-700">{tanggal}</p>
      <p
        suppressHydrationWarning
        className="mt-0.5 font-mono text-2xl font-bold tracking-tight text-slate-900"
      >
        {jam} <span className="text-sm font-semibold text-blue-700">WIB</span>
      </p>
    </div>
  );
}
