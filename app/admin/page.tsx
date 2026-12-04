import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatTanggalIndo,
  formatWaktuWIB,
  getJakartaNowParts,
  pad2,
} from "@/lib/datetime";
import {
  KehadiranChart,
  type GrafikKehadiranItem,
} from "@/components/admin/kehadiran-chart";

export const metadata: Metadata = {
  title: "Dashboard Admin | AbsensiKu",
};

const LABEL_JENIS: Record<string, string> = {
  izin: "Izin",
  sakit: "Sakit",
  cuti: "Cuti",
};

function geserTanggal(year: number, month: number, day: number, offsetDays: number): string {
  const dt = new Date(Date.UTC(year, month - 1, day + offsetDays));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(
    dt.getUTCDate()
  )}`;
}

function formatLabelPendek(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  }).format(dt);
}

async function KontenDashboardAdmin() {
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const jakartaNow = getJakartaNowParts();
  const todayStr = jakartaNow.dateStr;
  const sevenDaysAgoStr = geserTanggal(
    jakartaNow.year,
    jakartaNow.month,
    jakartaNow.day,
    -6
  );

  // Ambil seluruh data dashboard sekaligus (4 query paralel, tanpa N+1)
  const [
    { data: karyawanRows, error: karyawanErr },
    { data: attendance7Days, error: attErr },
    { data: approvedTodayLeaves, error: leaveTodayErr },
    { data: pendingLeaves, error: pendingErr },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, nama, jabatan")
      .eq("role", "karyawan"),
    supabase
      .from("attendances")
      .select("id, user_id, tanggal, jam_masuk, jam_pulang, status")
      .gte("tanggal", sevenDaysAgoStr)
      .lte("tanggal", todayStr)
      .order("jam_masuk", { ascending: false }),
    supabase
      .from("leave_requests")
      .select("user_id")
      .eq("status", "disetujui")
      .lte("tanggal_mulai", todayStr)
      .gte("tanggal_selesai", todayStr),
    supabase
      .from("leave_requests")
      .select("id, jenis, tanggal_mulai, tanggal_selesai, alasan, profiles(nama)")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const errorMessage =
    karyawanErr?.message ||
    attErr?.message ||
    leaveTodayErr?.message ||
    pendingErr?.message;

  if (errorMessage) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Gagal memuat data dashboard admin: {errorMessage}
      </div>
    );
  }

  const karyawanMap = new Map<string, { nama: string; jabatan: string }>();
  for (const k of karyawanRows ?? []) {
    karyawanMap.set(k.id, {
      nama: k.nama || "Karyawan",
      jabatan: k.jabatan ?? "",
    });
  }

  const totalKaryawan = karyawanMap.size;
  const attList = (attendance7Days ?? []).filter((a) =>
    karyawanMap.has(a.user_id)
  );

  const absensiHariIni = attList.filter((a) => a.tanggal === todayStr);
  const hadirUserIds = new Set(absensiHariIni.map((a) => a.user_id));

  const hadirHariIni = absensiHariIni.length; // Termasuk terlambat
  const terlambatHariIni = absensiHariIni.filter(
    (a) => a.status === "terlambat"
  ).length;

  const izinUserIds = new Set(
    (approvedTodayLeaves ?? [])
      .map((l) => l.user_id)
      .filter((uid) => karyawanMap.has(uid))
  );
  const izinHariIni = izinUserIds.size;

  let belumAbsen = 0;
  for (const uid of karyawanMap.keys()) {
    if (!hadirUserIds.has(uid) && !izinUserIds.has(uid)) {
      belumAbsen += 1;
    }
  }

  // Susun data grafik 7 hari terakhir (urut terlama -> hari ini)
  const chartBuckets = new Map<string, { hadir: number; terlambat: number }>();
  const last7Dates: string[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dStr = geserTanggal(
      jakartaNow.year,
      jakartaNow.month,
      jakartaNow.day,
      offset
    );
    last7Dates.push(dStr);
    chartBuckets.set(dStr, { hadir: 0, terlambat: 0 });
  }

  for (const att of attList) {
    const bucket = chartBuckets.get(att.tanggal);
    if (!bucket) continue;
    if (att.status === "terlambat") {
      bucket.terlambat += 1;
    } else {
      bucket.hadir += 1;
    }
  }

  const grafikData: GrafikKehadiranItem[] = last7Dates.map((dStr) => {
    const bucket = chartBuckets.get(dStr) ?? { hadir: 0, terlambat: 0 };
    return {
      label: formatLabelPendek(dStr),
      hadir: bucket.hadir,
      terlambat: bucket.terlambat,
    };
  });

  return (
    <div className="space-y-6">
      {/* Header Sapaan */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Halo, {profile.nama}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan kehadiran karyawan hari ini —{" "}
            <span className="font-medium text-slate-800">
              {formatTanggalIndo(todayStr)}
            </span>
          </p>
        </div>

        <Link
          href="/admin/laporan"
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Lihat Laporan Bulanan
        </Link>
      </section>

      {/* Kartu Ringkasan Hari Ini */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Karyawan</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {totalKaryawan}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Hadir Hari Ini</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {hadirHariIni}
          </p>
          <p className="mt-1 text-xs text-slate-400">Termasuk terlambat</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Terlambat</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {terlambatHariIni}
          </p>
          <p className="mt-1 text-xs text-slate-400">Masuk &gt; 08:00 WIB</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Izin / Sakit / Cuti</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {izinHariIni}
          </p>
          <p className="mt-1 text-xs text-slate-400">Disetujui hari ini</p>
        </div>

        <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
          <p className="text-xs font-medium text-slate-500">Belum Absen</p>
          <p className="mt-2 text-3xl font-bold text-rose-600">{belumAbsen}</p>
        </div>
      </section>

      {/* Grafik 7 Hari Terakhir & Pengajuan Izin Pending */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">
            Kehadiran 7 Hari Terakhir
          </h2>
          <p className="mb-4 mt-1 text-xs text-slate-500">
            Perbandingan karyawan masuk tepat waktu vs terlambat (WIB)
          </p>
          <KehadiranChart data={grafikData} />
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Pengajuan Izin Pending
              </h2>
              <Link
                href="/admin/izin?status=pending"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Kelola Semua →
              </Link>
            </div>

            {(pendingLeaves ?? []).length === 0 ? (
              <p className="mt-6 rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
                Tidak ada pengajuan izin yang menunggu persetujuan.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {(pendingLeaves ?? []).map((item) => {
                  const prof = Array.isArray(item.profiles)
                    ? item.profiles[0]
                    : item.profiles;
                  const namaKaryawan = prof?.nama || "Karyawan";
                  const rentang =
                    item.tanggal_mulai === item.tanggal_selesai
                      ? formatTanggalIndo(item.tanggal_mulai)
                      : `${formatTanggalIndo(item.tanggal_mulai)} — ${formatTanggalIndo(
                          item.tanggal_selesai
                        )}`;

                  return (
                    <li key={item.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {namaKaryawan}
                        </p>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          {LABEL_JENIS[item.jenis] ?? item.jenis}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{rentang}</p>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                        {item.alasan}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <Link
              href="/admin/izin"
              className="block w-full rounded-lg border border-slate-300 py-2 text-center text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Buka Halaman Persetujuan Izin
            </Link>
          </div>
        </section>
      </div>

      {/* Tabel Absensi Hari Ini */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            Absensi Hari Ini
          </h2>
          <Link
            href="/admin/absensi"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Lihat Semua Absensi →
          </Link>
        </div>

        {absensiHariIni.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Belum ada karyawan yang mencatat absensi hari ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3 sm:px-6">Nama</th>
                  <th className="px-4 py-3 sm:px-6">Jam Masuk</th>
                  <th className="px-4 py-3 sm:px-6">Jam Pulang</th>
                  <th className="px-4 py-3 sm:px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {absensiHariIni.map((row) => {
                  const info = karyawanMap.get(row.user_id);
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 sm:px-6">
                        {info?.nama ?? "Karyawan"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-700 sm:px-6">
                        {formatWaktuWIB(row.jam_masuk)} WIB
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-700 sm:px-6">
                        {row.jam_pulang
                          ? `${formatWaktuWIB(row.jam_pulang)} WIB`
                          : "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 sm:px-6">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            row.status === "terlambat"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {row.status === "terlambat" ? "Terlambat" : "Hadir"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat dashboard admin...
        </div>
      }
    >
      <KontenDashboardAdmin />
    </Suspense>
  );
}
