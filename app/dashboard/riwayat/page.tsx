import { Suspense } from "react";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatTanggalIndo,
  formatWaktuWIB,
  getJakartaNowParts,
  getMonthRange,
  NAMA_BULAN,
} from "@/lib/datetime";
import { RiwayatFilter } from "@/components/karyawan/riwayat-filter";

export const metadata: Metadata = {
  title: "Riwayat Absensi | AbsensiKu",
};

async function KontenRiwayat({
  searchParams,
}: {
  searchParams: Promise<{ bulan?: string; tahun?: string }>;
}) {
  const profile = await requireRole("karyawan");
  const supabase = await createClient();
  const params = await searchParams;

  const jakartaNow = getJakartaNowParts();
  const parsedBulan = Number.parseInt(String(params.bulan ?? ""), 10);
  const parsedTahun = Number.parseInt(String(params.tahun ?? ""), 10);

  const selectedMonth =
    Number.isFinite(parsedBulan) && parsedBulan >= 1 && parsedBulan <= 12
      ? parsedBulan
      : jakartaNow.month;
  const selectedYear =
    Number.isFinite(parsedTahun) && parsedTahun >= 2000 && parsedTahun <= 2100
      ? parsedTahun
      : jakartaNow.year;

  const { startStr, endStr } = getMonthRange(selectedYear, selectedMonth);

  const { data: rows, error } = await supabase
    .from("attendances")
    .select("id, tanggal, jam_masuk, jam_pulang, status")
    .eq("user_id", profile.id)
    .gte("tanggal", startStr)
    .lte("tanggal", endStr)
    .order("tanggal", { ascending: false });

  const attendanceList = rows ?? [];
  const labelPeriode = `${NAMA_BULAN[selectedMonth - 1]} ${selectedYear}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Riwayat Absensi</h1>
        <p className="mt-1 text-sm text-slate-600">
          Catatan kehadiran Anda untuk periode{" "}
          <span className="font-semibold text-slate-800">{labelPeriode}</span>.
        </p>
      </div>

      <RiwayatFilter
        key={`${selectedYear}-${selectedMonth}`}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        currentMonth={jakartaNow.month}
        currentYear={jakartaNow.year}
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          Gagal memuat riwayat absensi: {error.message}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {attendanceList.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-base font-semibold text-slate-800">
                Belum ada riwayat absensi
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Tidak ditemukan data absensi pada periode {labelPeriode}.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3.5 sm:px-6">Tanggal</th>
                    <th className="px-4 py-3.5 sm:px-6">Jam Masuk</th>
                    <th className="px-4 py-3.5 sm:px-6">Jam Pulang</th>
                    <th className="px-4 py-3.5 sm:px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {attendanceList.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900 sm:px-6">
                        {formatTanggalIndo(row.tanggal)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-700 sm:px-6">
                        {formatWaktuWIB(row.jam_masuk)} WIB
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-700 sm:px-6">
                        {row.jam_pulang
                          ? `${formatWaktuWIB(row.jam_pulang)} WIB`
                          : "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                            row.status === "terlambat"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {row.status === "terlambat" ? "Terlambat" : "Hadir"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function RiwayatPage(props: PageProps<"/dashboard/riwayat">) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat riwayat absensi...
        </div>
      }
    >
      <KontenRiwayat searchParams={props.searchParams} />
    </Suspense>
  );
}
