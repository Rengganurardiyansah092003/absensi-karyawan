import { Suspense } from "react";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatTanggalIndo,
  formatWaktuWIB,
  getJakartaNowParts,
} from "@/lib/datetime";
import { getDaftarKaryawan, getRekapBulanan } from "@/lib/laporan";
import { LaporanManager } from "@/components/admin/laporan-manager";

export const metadata: Metadata = {
  title: "Laporan Absensi | AbsensiKu",
};

async function KontenAdminLaporan({
  searchParams,
}: {
  searchParams: Promise<{ bulan?: string; tahun?: string; userId?: string }>;
}) {
  await requireRole("admin");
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
  const selectedUserId = String(params.userId ?? "").trim();

  let result:
    | {
        ok: true;
        karyawanList: Awaited<ReturnType<typeof getDaftarKaryawan>>;
        rows: Awaited<ReturnType<typeof getRekapBulanan>>;
      }
    | { ok: false; message: string };

  try {
    const [karyawanList, rows] = await Promise.all([
      getDaftarKaryawan(supabase),
      getRekapBulanan(supabase, {
        year: selectedYear,
        month: selectedMonth,
        userId: selectedUserId || undefined,
      }),
    ]);

    result = { ok: true, karyawanList, rows };
  } catch (err) {
    result = {
      ok: false,
      message:
        err instanceof Error ? err.message : "Gagal memuat data laporan.",
    };
  }

  if (!result.ok) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        {result.message}
      </div>
    );
  }

  const tanggalCetakLabel = `${formatTanggalIndo(jakartaNow.dateStr)} pukul ${formatWaktuWIB(
    new Date().toISOString()
  )} WIB`;

  return (
    <LaporanManager
      key={`${selectedYear}-${selectedMonth}-${selectedUserId}`}
      rows={result.rows}
      karyawanList={result.karyawanList}
      selectedMonth={selectedMonth}
      selectedYear={selectedYear}
      selectedUserId={selectedUserId}
      currentMonth={jakartaNow.month}
      currentYear={jakartaNow.year}
      tanggalCetakLabel={tanggalCetakLabel}
    />
  );
}

export default function AdminLaporanPage(props: PageProps<"/admin/laporan">) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat laporan bulanan...
        </div>
      }
    >
      <KontenAdminLaporan searchParams={props.searchParams} />
    </Suspense>
  );
}
