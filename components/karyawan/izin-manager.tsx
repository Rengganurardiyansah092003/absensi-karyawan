"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ajukanIzin,
  batalkanIzin,
  type IzinActionResult,
} from "@/app/dashboard/izin/actions";

export type IzinKaryawanRow = {
  id: string;
  jenis: "izin" | "sakit" | "cuti";
  tanggalMulaiLabel: string;
  tanggalSelesaiLabel: string;
  isSameDay: boolean;
  alasan: string;
  status: "pending" | "disetujui" | "ditolak";
};

const LABEL_JENIS: Record<IzinKaryawanRow["jenis"], string> = {
  izin: "Izin",
  sakit: "Sakit",
  cuti: "Cuti",
};

const STYLE_STATUS: Record<
  IzinKaryawanRow["status"],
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

export function IzinManager({
  items,
  todayStr,
  minAllowedDateStr,
}: {
  items: IzinKaryawanRow[];
  todayStr: string;
  minAllowedDateStr: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [jenis, setJenis] = useState<"izin" | "sakit" | "cuti">("izin");
  const [tanggalMulai, setTanggalMulai] = useState(todayStr);
  const [tanggalSelesai, setTanggalSelesai] = useState(todayStr);
  const [alasan, setAlasan] = useState("");
  const [feedback, setFeedback] = useState<IzinActionResult | null>(null);
  const [targetBatalkan, setTargetBatalkan] = useState<IzinKaryawanRow | null>(
    null
  );

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const formData = new FormData();
    formData.set("jenis", jenis);
    formData.set("tanggal_mulai", tanggalMulai);
    formData.set("tanggal_selesai", tanggalSelesai);
    formData.set("alasan", alasan);

    startTransition(async () => {
      const res = await ajukanIzin(formData);
      setFeedback(res);
      if (res.ok) {
        setAlasan("");
        setJenis("izin");
        setTanggalMulai(todayStr);
        setTanggalSelesai(todayStr);
        router.refresh();
      }
    });
  }

  function handleKonfirmasiBatal() {
    if (!targetBatalkan) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await batalkanIzin(targetBatalkan.id);
      setTargetBatalkan(null);
      setFeedback(res);
      if (res.ok) {
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pengajuan Izin</h1>
        <p className="mt-1 text-sm text-slate-600">
          Ajukan izin, sakit, atau cuti dan pantau status persetujuannya.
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Pengajuan */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">
            Form Pengajuan Baru
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Tanggal mulai maksimal 7 hari ke belakang. Alasan minimal 10 karakter.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="izin-jenis"
                className="block text-sm font-medium text-slate-700"
              >
                Jenis Pengajuan
              </label>
              <select
                id="izin-jenis"
                name="jenis"
                value={jenis}
                disabled={isPending}
                onChange={(e) =>
                  setJenis(e.target.value as "izin" | "sakit" | "cuti")
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value="izin">Izin</option>
                <option value="sakit">Sakit</option>
                <option value="cuti">Cuti</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="izin-mulai"
                  className="block text-sm font-medium text-slate-700"
                >
                  Tanggal Mulai
                </label>
                <input
                  id="izin-mulai"
                  name="tanggal_mulai"
                  type="date"
                  required
                  min={minAllowedDateStr}
                  value={tanggalMulai}
                  disabled={isPending}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTanggalMulai(val);
                    if (tanggalSelesai < val) {
                      setTanggalSelesai(val);
                    }
                  }}
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="izin-selesai"
                  className="block text-sm font-medium text-slate-700"
                >
                  Tanggal Selesai
                </label>
                <input
                  id="izin-selesai"
                  name="tanggal_selesai"
                  type="date"
                  required
                  min={tanggalMulai}
                  value={tanggalSelesai}
                  disabled={isPending}
                  onChange={(e) => setTanggalSelesai(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="izin-alasan"
                  className="block text-sm font-medium text-slate-700"
                >
                  Alasan
                </label>
                <span className="text-xs text-slate-400">
                  {alasan.trim().length}/10+ karakter
                </span>
              </div>
              <textarea
                id="izin-alasan"
                name="alasan"
                rows={4}
                required
                minLength={10}
                disabled={isPending}
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                placeholder="Jelaskan keperluan izin, sakit, atau cuti Anda secara singkat..."
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {isPending ? "Mengirim..." : "Kirim Pengajuan"}
            </button>
          </form>
        </section>

        {/* Daftar Pengajuan Milik Sendiri */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">
              Riwayat Pengajuan Saya
            </h2>
          </div>

          {items.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-base font-semibold text-slate-800">
                Belum ada pengajuan izin
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Pengajuan izin, sakit, atau cuti yang Anda kirim akan muncul di
                sini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {items.map((item) => {
                const statusInfo = STYLE_STATUS[item.status];
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {LABEL_JENIS[item.jenis]}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusInfo.className}`}
                        >
                          {statusInfo.label}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900">
                        {item.isSameDay
                          ? item.tanggalMulaiLabel
                          : `${item.tanggalMulaiLabel} — ${item.tanggalSelesaiLabel}`}
                      </p>

                      <p className="text-sm text-slate-600">{item.alasan}</p>
                    </div>

                    {item.status === "pending" ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setTargetBatalkan(item)}
                        className="shrink-0 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                      >
                        Batalkan
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Dialog Konfirmasi Batalkan */}
      {targetBatalkan ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-batal-izin"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="judul-batal-izin" className="text-lg font-bold text-slate-900">
              Batalkan Pengajuan?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Anda yakin ingin membatalkan pengajuan{" "}
              <span className="font-semibold text-slate-900">
                {LABEL_JENIS[targetBatalkan.jenis]}
              </span>{" "}
              pada tanggal{" "}
              <span className="font-semibold text-slate-900">
                {targetBatalkan.isSameDay
                  ? targetBatalkan.tanggalMulaiLabel
                  : `${targetBatalkan.tanggalMulaiLabel} — ${targetBatalkan.tanggalSelesaiLabel}`}
              </span>
              ?
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setTargetBatalkan(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleKonfirmasiBatal}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:bg-rose-400"
              >
                {isPending ? "Membatalkan..." : "Ya, Batalkan"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
