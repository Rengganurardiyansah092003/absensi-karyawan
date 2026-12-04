"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  setujuiIzin,
  tolakIzin,
  type AdminIzinActionResult,
} from "@/app/admin/izin/actions";

export type IzinAdminRow = {
  id: string;
  namaKaryawan: string;
  jabatan: string;
  jenis: "izin" | "sakit" | "cuti";
  tanggalMulaiLabel: string;
  tanggalSelesaiLabel: string;
  isSameDay: boolean;
  alasan: string;
  status: "pending" | "disetujui" | "ditolak";
};

export type FilterStatus = "semua" | "pending" | "disetujui" | "ditolak";

const FILTER_OPTIONS: Array<{ value: FilterStatus; label: string }> = [
  { value: "semua", label: "Semua" },
  { value: "pending", label: "Pending" },
  { value: "disetujui", label: "Disetujui" },
  { value: "ditolak", label: "Ditolak" },
];

const LABEL_JENIS: Record<IzinAdminRow["jenis"], string> = {
  izin: "Izin",
  sakit: "Sakit",
  cuti: "Cuti",
};

const STYLE_STATUS: Record<
  IzinAdminRow["status"],
  { label: string; className: string }
> = {
  pending: {
    label: "Pending",
    className: "bg-amber-100 text-amber-800",
  },
  disetujui: {
    label: "Disetujui",
    className: "bg-emerald-100 text-emerald-800",
  },
  ditolak: {
    label: "Ditolak",
    className: "bg-rose-100 text-rose-800",
  },
};

export function IzinAdminManager({
  items,
  activeFilter,
}: {
  items: IzinAdminRow[];
  activeFilter: FilterStatus;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<AdminIzinActionResult | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<{
    item: IzinAdminRow;
    aksi: "disetujui" | "ditolak";
  } | null>(null);

  function handleKonfirmasiAksi() {
    if (!konfirmasi) return;
    setFeedback(null);

    const { item, aksi } = konfirmasi;
    startTransition(async () => {
      const res =
        aksi === "disetujui"
          ? await setujuiIzin(item.id)
          : await tolakIzin(item.id);
      setKonfirmasi(null);
      setFeedback(res);
      if (res.ok) {
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Persetujuan Izin</h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola pengajuan izin, sakit, dan cuti dari seluruh karyawan.
        </p>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline hover:no-underline"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {/* Filter Status */}
      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => {
          const aktif = activeFilter === opt.value;
          const href =
            opt.value === "semua"
              ? "/admin/izin"
              : `/admin/izin?status=${opt.value}`;
          return (
            <Link
              key={opt.value}
              href={href}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                aktif
                  ? "bg-slate-900 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {opt.label}
            </Link>
          );
        })}
      </div>

      {/* Tabel Pengajuan */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {items.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-800">
              Tidak ada pengajuan izin
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {activeFilter === "semua"
                ? "Belum ada karyawan yang mengajukan izin, sakit, atau cuti."
                : `Tidak ada pengajuan dengan status "${activeFilter}".`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3.5 sm:px-6">Karyawan</th>
                  <th className="px-4 py-3.5 sm:px-6">Jenis</th>
                  <th className="px-4 py-3.5 sm:px-6">Rentang Tanggal</th>
                  <th className="px-4 py-3.5 sm:px-6">Alasan</th>
                  <th className="px-4 py-3.5 sm:px-6">Status</th>
                  <th className="px-4 py-3.5 text-right sm:px-6">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {items.map((item) => {
                  const statusInfo = STYLE_STATUS[item.status];
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                        <p className="font-medium text-slate-900">
                          {item.namaKaryawan}
                        </p>
                        {item.jabatan ? (
                          <p className="text-xs text-slate-500">{item.jabatan}</p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                        <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {LABEL_JENIS[item.jenis]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700 sm:px-6">
                        {item.isSameDay
                          ? item.tanggalMulaiLabel
                          : `${item.tanggalMulaiLabel} — ${item.tanggalSelesaiLabel}`}
                      </td>
                      <td className="max-w-xs px-4 py-3.5 text-slate-600 sm:px-6">
                        <p className="line-clamp-2">{item.alasan}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusInfo.className}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right sm:px-6">
                        {item.status === "pending" ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                setKonfirmasi({ item, aksi: "disetujui" })
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                setKonfirmasi({ item, aksi: "ditolak" })
                              }
                              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Selesai</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dialog Konfirmasi Setujui / Tolak */}
      {konfirmasi ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-konfirmasi-izin"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2
              id="judul-konfirmasi-izin"
              className="text-lg font-bold text-slate-900"
            >
              {konfirmasi.aksi === "disetujui"
                ? "Setujui Pengajuan Izin?"
                : "Tolak Pengajuan Izin?"}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Anda akan{" "}
              <span className="font-semibold text-slate-900">
                {konfirmasi.aksi === "disetujui" ? "menyetujui" : "menolak"}
              </span>{" "}
              pengajuan{" "}
              <span className="font-semibold text-slate-900">
                {LABEL_JENIS[konfirmasi.item.jenis]}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-slate-900">
                {konfirmasi.item.namaKaryawan}
              </span>{" "}
              pada tanggal{" "}
              <span className="font-semibold text-slate-900">
                {konfirmasi.item.isSameDay
                  ? konfirmasi.item.tanggalMulaiLabel
                  : `${konfirmasi.item.tanggalMulaiLabel} — ${konfirmasi.item.tanggalSelesaiLabel}`}
              </span>
              .
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setKonfirmasi(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleKonfirmasiAksi}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                  konfirmasi.aksi === "disetujui"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {isPending
                  ? "Memproses..."
                  : konfirmasi.aksi === "disetujui"
                  ? "Ya, Setujui"
                  : "Ya, Tolak"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
