"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NAMA_BULAN } from "@/lib/datetime";

type RiwayatFilterProps = {
  selectedMonth: number;
  selectedYear: number;
  currentMonth: number;
  currentYear: number;
};

export function RiwayatFilter({
  selectedMonth,
  selectedYear,
  currentMonth,
  currentYear,
}: RiwayatFilterProps) {
  const router = useRouter();
  const [bulan, setBulan] = useState(selectedMonth);
  const [tahun, setTahun] = useState(selectedYear);

  // Buat daftar tahun di sekitar tahun berjalan (dan pastikan selectedYear tetap masuk)
  const yearsSet = new Set<number>([
    currentYear - 3,
    currentYear - 2,
    currentYear - 1,
    currentYear,
    currentYear + 1,
    selectedYear,
  ]);
  const years = Array.from(yearsSet).sort((a, b) => b - a);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    router.push(`/dashboard/riwayat?bulan=${bulan}&tahun=${tahun}`);
  }

  const isBulanIni =
    selectedMonth === currentMonth && selectedYear === currentYear;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end"
    >
      <div className="flex-1">
        <label
          htmlFor="filter-bulan"
          className="block text-xs font-semibold text-slate-600"
        >
          Bulan
        </label>
        <select
          id="filter-bulan"
          value={bulan}
          onChange={(e) => setBulan(Number(e.target.value))}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        >
          {NAMA_BULAN.map((nama, idx) => (
            <option key={nama} value={idx + 1}>
              {nama}
            </option>
          ))}
        </select>
      </div>

      <div className="w-full sm:w-36">
        <label
          htmlFor="filter-tahun"
          className="block text-xs font-semibold text-slate-600"
        >
          Tahun
        </label>
        <select
          id="filter-tahun"
          value={tahun}
          onChange={(e) => setTahun(Number(e.target.value))}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          Tampilkan
        </button>

        {!isBulanIni ? (
          <Link
            href="/dashboard/riwayat"
            className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Bulan Ini
          </Link>
        ) : null}
      </div>
    </form>
  );
}
