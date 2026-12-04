"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { KaryawanOption } from "@/lib/laporan";

type AbsensiAdminFilterProps = {
  karyawanList: KaryawanOption[];
  selectedTanggal: string;
  selectedUserId: string;
  todayStr: string;
};

export function AbsensiAdminFilter({
  karyawanList,
  selectedTanggal,
  selectedUserId,
  todayStr,
}: AbsensiAdminFilterProps) {
  const router = useRouter();
  const [tanggal, setTanggal] = useState(selectedTanggal);
  const [userId, setUserId] = useState(selectedUserId);

  function buatUrl(tgl: string, uid: string) {
    const params = new URLSearchParams();
    if (tgl) params.set("tanggal", tgl);
    if (uid) params.set("userId", uid);
    const qs = params.toString();
    return qs ? `/admin/absensi?${qs}` : "/admin/absensi";
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    router.push(buatUrl(tanggal, userId));
  }

  const hasFilter = Boolean(selectedTanggal || selectedUserId);

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-end"
    >
      <div className="w-full lg:w-52">
        <label
          htmlFor="filter-tanggal"
          className="block text-xs font-semibold text-slate-600"
        >
          Tanggal (Satu Hari)
        </label>
        <input
          id="filter-tanggal"
          type="date"
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div className="flex-1">
        <label
          htmlFor="filter-karyawan"
          className="block text-xs font-semibold text-slate-600"
        >
          Karyawan
        </label>
        <select
          id="filter-karyawan"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        >
          <option value="">Semua Karyawan</option>
          {karyawanList.map((k) => (
            <option key={k.id} value={k.id}>
              {k.nama}
              {k.jabatan ? ` (${k.jabatan})` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          Terapkan Filter
        </button>

        <Link
          href={buatUrl(todayStr, selectedUserId)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Hari Ini
        </Link>

        {hasFilter ? (
          <Link
            href="/admin/absensi"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Reset
          </Link>
        ) : null}
      </div>
    </form>
  );
}
