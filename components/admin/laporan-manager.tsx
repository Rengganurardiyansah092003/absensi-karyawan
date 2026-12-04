"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { NAMA_BULAN, pad2 } from "@/lib/datetime";
import type { KaryawanOption, RekapBulananRow } from "@/lib/laporan";

type LaporanManagerProps = {
  rows: RekapBulananRow[];
  karyawanList: KaryawanOption[];
  selectedMonth: number;
  selectedYear: number;
  selectedUserId: string;
  currentMonth: number;
  currentYear: number;
  tanggalCetakLabel: string;
};

export function LaporanManager({
  rows,
  karyawanList,
  selectedMonth,
  selectedYear,
  selectedUserId,
  currentMonth,
  currentYear,
  tanggalCetakLabel,
}: LaporanManagerProps) {
  const router = useRouter();
  const [bulan, setBulan] = useState(selectedMonth);
  const [tahun, setTahun] = useState(selectedYear);
  const [userId, setUserId] = useState(selectedUserId);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const yearsSet = new Set<number>([
    currentYear - 3,
    currentYear - 2,
    currentYear - 1,
    currentYear,
    currentYear + 1,
    selectedYear,
  ]);
  const years = Array.from(yearsSet).sort((a, b) => b - a);

  const periodeLabel = `${NAMA_BULAN[selectedMonth - 1]} ${selectedYear}`;
  const excelParams = new URLSearchParams({
    bulan: String(selectedMonth),
    tahun: String(selectedYear),
  });
  if (selectedUserId) {
    excelParams.set("userId", selectedUserId);
  }
  const excelUrl = `/api/laporan/export?${excelParams.toString()}`;

  function handleFilterSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams({
      bulan: String(bulan),
      tahun: String(tahun),
    });
    if (userId) params.set("userId", userId);
    router.push(`/admin/laporan?${params.toString()}`);
  }

  function handleExportPdf() {
    setIsExportingPdf(true);
    try {
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

      doc.setFontSize(15);
      doc.text(`Laporan Absensi Karyawan - ${periodeLabel}`, 14, 16);

      doc.setFontSize(10);
      doc.setTextColor(80);
      doc.text(`Tanggal Cetak: ${tanggalCetakLabel}`, 14, 23);

      const totals = rows.reduce(
        (acc, r) => ({
          hadir: acc.hadir + r.hadir,
          terlambat: acc.terlambat + r.terlambat,
          izin: acc.izin + r.izin,
          sakit: acc.sakit + r.sakit,
          cuti: acc.cuti + r.cuti,
          alpa: acc.alpa + r.alpa,
        }),
        { hadir: 0, terlambat: 0, izin: 0, sakit: 0, cuti: 0, alpa: 0 }
      );

      const bodyRows = rows.map((r, idx) => [
        String(idx + 1),
        r.nama,
        r.jabatan || "-",
        String(r.hadir),
        String(r.terlambat),
        String(r.izin),
        String(r.sakit),
        String(r.cuti),
        String(r.alpa),
      ]);

      if (rows.length > 0) {
        bodyRows.push([
          "",
          "Total",
          "",
          String(totals.hadir),
          String(totals.terlambat),
          String(totals.izin),
          String(totals.sakit),
          String(totals.cuti),
          String(totals.alpa),
        ]);
      }

      autoTable(doc, {
        startY: 28,
        head: [
          [
            "No",
            "Nama Karyawan",
            "Jabatan",
            "Hadir",
            "Terlambat",
            "Izin",
            "Sakit",
            "Cuti",
            "Alpa",
          ],
        ],
        body: bodyRows,
        styles: { fontSize: 9, cellPadding: 2.5 },
        headStyles: { fillColor: [30, 41, 59], textColor: 255 },
        columnStyles: {
          0: { halign: "center", cellWidth: 12 },
          3: { halign: "center" },
          4: { halign: "center" },
          5: { halign: "center" },
          6: { halign: "center" },
          7: { halign: "center" },
          8: { halign: "center" },
        },
      });

      doc.save(`laporan-absensi-${selectedYear}-${pad2(selectedMonth)}.pdf`);
    } finally {
      setIsExportingPdf(false);
    }
  }

  const isDefault =
    selectedMonth === currentMonth &&
    selectedYear === currentYear &&
    !selectedUserId;

  return (
    <div className="space-y-6">
      {/* Header & Tombol Export */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Laporan Rekap Bulanan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rekapitulasi kehadiran dan ketidakhadiran periode{" "}
            <span className="font-semibold text-slate-800">{periodeLabel}</span>
            .
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={excelUrl}
            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            Export Excel
          </a>

          <button
            type="button"
            disabled={isExportingPdf || rows.length === 0}
            onClick={handleExportPdf}
            className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isExportingPdf ? "Membuat PDF..." : "Export PDF"}
          </button>
        </div>
      </div>

      {/* Form Filter */}
      <form
        onSubmit={handleFilterSubmit}
        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-end"
      >
        <div className="w-full lg:w-44">
          <label
            htmlFor="laporan-bulan"
            className="block text-xs font-semibold text-slate-600"
          >
            Bulan
          </label>
          <select
            id="laporan-bulan"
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

        <div className="w-full lg:w-32">
          <label
            htmlFor="laporan-tahun"
            className="block text-xs font-semibold text-slate-600"
          >
            Tahun
          </label>
          <select
            id="laporan-tahun"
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

        <div className="flex-1">
          <label
            htmlFor="laporan-karyawan"
            className="block text-xs font-semibold text-slate-600"
          >
            Karyawan
          </label>
          <select
            id="laporan-karyawan"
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

        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Tampilkan
          </button>

          {!isDefault ? (
            <Link
              href="/admin/laporan"
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Reset
            </Link>
          ) : null}
        </div>
      </form>

      {/* Tabel Rekap */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {rows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-800">
              Belum ada data karyawan
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Tambahkan karyawan terlebih dahulu untuk melihat laporan rekap.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3.5 sm:px-6">Nama Karyawan</th>
                  <th className="px-3 py-3.5 text-center">Hadir</th>
                  <th className="px-3 py-3.5 text-center">Terlambat</th>
                  <th className="px-3 py-3.5 text-center">Izin</th>
                  <th className="px-3 py-3.5 text-center">Sakit</th>
                  <th className="px-3 py-3.5 text-center">Cuti</th>
                  <th className="px-3 py-3.5 text-center sm:px-6">Alpa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {rows.map((row) => (
                  <tr key={row.userId} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                      <p className="font-medium text-slate-900">{row.nama}</p>
                      {row.jabatan ? (
                        <p className="text-xs text-slate-500">{row.jabatan}</p>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-center font-semibold text-emerald-600">
                      {row.hadir}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-center font-semibold text-amber-600">
                      {row.terlambat}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-center font-semibold text-blue-600">
                      {row.izin}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-center font-semibold text-indigo-600">
                      {row.sakit}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-center font-semibold text-cyan-600">
                      {row.cuti}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-center font-semibold text-rose-600 sm:px-6">
                      {row.alpa}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Catatan: Kolom <strong>Alpa</strong> dihitung dari hari kerja
        (Senin–Jumat) pada periode yang sudah lewat (zona waktu Asia/Jakarta)
        tanpa catatan absensi dan tanpa izin yang disetujui.
      </p>
    </div>
  );
}
