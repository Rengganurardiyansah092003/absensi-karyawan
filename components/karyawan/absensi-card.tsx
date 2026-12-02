"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  absenMasuk,
  absenPulang,
  type AbsensiActionResult,
} from "@/app/dashboard/actions";

export type TodayAttendanceInfo = {
  jamMasukLabel: string;
  jamPulangLabel: string | null;
  status: "hadir" | "terlambat";
} | null;

export function AbsensiCard({
  todayAttendance,
}: {
  todayAttendance: TodayAttendanceInfo;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeAction, setActiveAction] = useState<"masuk" | "pulang" | null>(
    null
  );
  const [feedback, setFeedback] = useState<AbsensiActionResult | null>(null);

  const sudahMasuk = todayAttendance !== null;
  const sudahPulang = Boolean(todayAttendance?.jamPulangLabel);

  function handleAbsenMasuk() {
    setFeedback(null);
    setActiveAction("masuk");
    startTransition(async () => {
      const res = await absenMasuk();
      setFeedback(res);
      setActiveAction(null);
      if (res.ok) {
        router.refresh();
      }
    });
  }

  function handleAbsenPulang() {
    setFeedback(null);
    setActiveAction("pulang");
    startTransition(async () => {
      const res = await absenPulang();
      setFeedback(res);
      setActiveAction(null);
      if (res.ok) {
        router.refresh();
      }
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Status Absensi Hari Ini
          </p>

          {!sudahMasuk ? (
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                Belum Absen
              </span>
              <span className="text-sm text-slate-600">
                Anda belum mencatat absen masuk hari ini. Jam masuk normal pukul{" "}
                <strong className="text-slate-800">08:00 WIB</strong>.
              </span>
            </div>
          ) : !sudahPulang ? (
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                  todayAttendance.status === "terlambat"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {todayAttendance.status === "terlambat" ? "Terlambat" : "Hadir"}
              </span>
              <span className="text-sm text-slate-700">
                Sudah masuk pukul{" "}
                <strong className="text-slate-900">
                  {todayAttendance.jamMasukLabel} WIB
                </strong>
                . Jangan lupa absen pulang saat jam kerja berakhir.
              </span>
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                Sudah Pulang
              </span>
              <span className="text-sm text-slate-700">
                Masuk pukul{" "}
                <strong className="text-slate-900">
                  {todayAttendance.jamMasukLabel} WIB
                </strong>{" "}
                ({todayAttendance.status === "terlambat" ? "Terlambat" : "Hadir"}
                ) • Pulang pukul{" "}
                <strong className="text-slate-900">
                  {todayAttendance.jamPulangLabel} WIB
                </strong>
                .
              </span>
            </div>
          )}
        </div>

        {/* Tombol Aksi Absensi */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={sudahMasuk || isPending}
            onClick={handleAbsenMasuk}
            className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {isPending && activeAction === "masuk"
              ? "Memproses..."
              : "Absen Masuk"}
          </button>

          <button
            type="button"
            disabled={!sudahMasuk || sudahPulang || isPending}
            onClick={handleAbsenPulang}
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {isPending && activeAction === "pulang"
              ? "Memproses..."
              : "Absen Pulang"}
          </button>
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <p className="mt-4 text-xs text-slate-400">
        Waktu absensi dicatat otomatis menggunakan waktu server (WIB).
      </p>
    </section>
  );
}
