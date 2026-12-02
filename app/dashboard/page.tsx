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
  pad2,
} from "@/lib/datetime";
import { LiveClock } from "@/components/karyawan/live-clock";
import {
  AbsensiCard,
  type TodayAttendanceInfo,
} from "@/components/karyawan/absensi-card";

export const metadata: Metadata = {
  title: "Dashboard Karyawan | AbsensiKu",
};

// Mengumpulkan seluruh tanggal YYYY-MM-DD di bulan berjalan yang tercakup oleh izin yang disetujui
function kumpulkanTanggalIzinDisetujui(
  leaves: Array<{ tanggal_mulai: string; tanggal_selesai: string }>,
  year: number,
  month: number,
  lastDay: number
): Set<string> {
  const result = new Set<string>();
  const { startStr, endStr } = getMonthRange(year, month);

  for (const leave of leaves) {
    const mulai = leave.tanggal_mulai > startStr ? leave.tanggal_mulai : startStr;
    const selesai = leave.tanggal_selesai < endStr ? leave.tanggal_selesai : endStr;

    const startDay = Number(mulai.slice(8, 10));
    const endDay = Math.min(lastDay, Number(selesai.slice(8, 10)));

    for (let d = startDay; d <= endDay; d += 1) {
      result.add(`${year}-${pad2(month)}-${pad2(d)}`);
    }
  }

  return result;
}

async function KontenDashboardKaryawan() {
  const profile = await requireRole("karyawan");
  const supabase = await createClient();

  const serverNow = new Date();
  const jakartaNow = getJakartaNowParts(serverNow);
  const { startStr, endStr, lastDay } = getMonthRange(
    jakartaNow.year,
    jakartaNow.month
  );

  // Ambil data absensi bulan ini (sampai hari ini) dan izin yang disetujui
  const [{ data: attendances }, { data: approvedLeaves }] = await Promise.all([
    supabase
      .from("attendances")
      .select("tanggal, jam_masuk, jam_pulang, status")
      .eq("user_id", profile.id)
      .gte("tanggal", startStr)
      .lte("tanggal", jakartaNow.dateStr),
    supabase
      .from("leave_requests")
      .select("tanggal_mulai, tanggal_selesai")
      .eq("user_id", profile.id)
      .eq("status", "disetujui")
      .lte("tanggal_mulai", endStr)
      .gte("tanggal_selesai", startStr),
  ]);

  const attendanceList = attendances ?? [];
  const attendanceDates = new Set(attendanceList.map((a) => a.tanggal));

  const todayRow = attendanceList.find((a) => a.tanggal === jakartaNow.dateStr);
  const todayAttendance: TodayAttendanceInfo = todayRow
    ? {
        jamMasukLabel: formatWaktuWIB(todayRow.jam_masuk),
        jamPulangLabel: todayRow.jam_pulang
          ? formatWaktuWIB(todayRow.jam_pulang)
          : null,
        status: todayRow.status === "terlambat" ? "terlambat" : "hadir",
      }
    : null;

  const jumlahHadir = attendanceList.filter((a) => a.status === "hadir").length;
  const jumlahTerlambat = attendanceList.filter(
    (a) => a.status === "terlambat"
  ).length;

  const approvedLeaveDates = kumpulkanTanggalIzinDisetujui(
    approvedLeaves ?? [],
    jakartaNow.year,
    jakartaNow.month,
    lastDay
  );
  const jumlahIzin = approvedLeaveDates.size;

  // Hitung alpa: hari kerja (Senin-Jumat) di bulan ini yang sudah lewat (< hari ini) tanpa absensi dan tanpa izin disetujui
  let jumlahAlpa = 0;
  for (let d = 1; d < jakartaNow.day; d += 1) {
    const dow = new Date(
      Date.UTC(jakartaNow.year, jakartaNow.month - 1, d)
    ).getUTCDay();
    const isHariKerja = dow >= 1 && dow <= 5;
    if (!isHariKerja) continue;

    const dateStr = `${jakartaNow.year}-${pad2(jakartaNow.month)}-${pad2(d)}`;
    if (!attendanceDates.has(dateStr) && !approvedLeaveDates.has(dateStr)) {
      jumlahAlpa += 1;
    }
  }

  const initialTanggal = formatTanggalIndo(jakartaNow.dateStr);
  const initialJam = `${pad2(jakartaNow.hour)}:${pad2(jakartaNow.minute)}:${pad2(
    jakartaNow.second
  )}`;
  const namaBulanIni = `${NAMA_BULAN[jakartaNow.month - 1]} ${jakartaNow.year}`;

  return (
    <div className="space-y-6">
      {/* Header Sapaan & Jam Berjalan */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Halo, {profile.nama}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {profile.jabatan
              ? `${profile.jabatan} • Portal Absensi Karyawan`
              : "Portal Absensi Karyawan AbsensiKu"}
          </p>
        </div>

        <LiveClock initialTanggal={initialTanggal} initialJam={initialJam} />
      </section>

      {/* Status Hari Ini & Tombol Absen */}
      <AbsensiCard todayAttendance={todayAttendance} />

      {/* Ringkasan Bulan Ini */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Ringkasan Bulan {namaBulanIni}
          </h2>
          <span className="text-xs text-slate-500">
            Alpa dihitung dari hari Senin–Jumat yang sudah lewat
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Hadir</p>
            <p className="mt-2 text-3xl font-bold text-emerald-600">
              {jumlahHadir}
            </p>
            <p className="mt-1 text-xs text-slate-400">Tepat waktu (≤ 08:00)</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Terlambat</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {jumlahTerlambat}
            </p>
            <p className="mt-1 text-xs text-slate-400">Masuk &gt; 08:00 WIB</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Izin</p>
            <p className="mt-2 text-3xl font-bold text-blue-600">
              {jumlahIzin}
            </p>
            <p className="mt-1 text-xs text-slate-400">Izin / sakit disetujui</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Alpa</p>
            <p className="mt-2 text-3xl font-bold text-rose-600">
              {jumlahAlpa}
            </p>
            <p className="mt-1 text-xs text-slate-400">Tanpa keterangan</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat data absensi...
        </div>
      }
    >
      <KontenDashboardKaryawan />
    </Suspense>
  );
}
