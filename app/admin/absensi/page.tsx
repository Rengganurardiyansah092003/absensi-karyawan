import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatTanggalIndo,
  formatWaktuWIB,
  getJakartaNowParts,
} from "@/lib/datetime";
import { getDaftarKaryawan } from "@/lib/laporan";
import { AbsensiAdminFilter } from "@/components/admin/absensi-admin-filter";

export const metadata: Metadata = {
  title: "Rekap Absensi | AbsensiKu",
};

const PAGE_SIZE = 15;

function buatUrlAbsensi(page: number, tanggal: string, userId: string): string {
  const params = new URLSearchParams();
  if (tanggal) params.set("tanggal", tanggal);
  if (userId) params.set("userId", userId);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/absensi?${qs}` : "/admin/absensi";
}

async function KontenAdminAbsensi({
  searchParams,
}: {
  searchParams: Promise<{ tanggal?: string; userId?: string; page?: string }>;
}) {
  await requireRole("admin");
  const supabase = await createClient();
  const params = await searchParams;

  const jakartaNow = getJakartaNowParts();
  const rawTanggal = String(params.tanggal ?? "").trim();
  const selectedTanggal = /^\d{4}-\d{2}-\d{2}$/.test(rawTanggal)
    ? rawTanggal
    : "";
  const selectedUserId = String(params.userId ?? "").trim();
  const parsedPage = Number.parseInt(String(params.page ?? "1"), 10);
  const requestedPage =
    Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const from = (requestedPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let attQuery = supabase
    .from("attendances")
    .select(
      "id, tanggal, jam_masuk, jam_pulang, status, profiles(nama, jabatan)",
      { count: "exact" }
    )
    .order("tanggal", { ascending: false })
    .order("jam_masuk", { ascending: false })
    .range(from, to);

  if (selectedTanggal) {
    attQuery = attQuery.eq("tanggal", selectedTanggal);
  }
  if (selectedUserId) {
    attQuery = attQuery.eq("user_id", selectedUserId);
  }

  const [karyawanList, { data: rows, count, error }] = await Promise.all([
    getDaftarKaryawan(supabase),
    attQuery,
  ]);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Gagal memuat data absensi: {error.message}
      </div>
    );
  }

  const totalItems = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const attendanceList = rows ?? [];

  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(currentPage * PAGE_SIZE, totalItems);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Data Absensi</h1>
        <p className="mt-1 text-sm text-slate-600">
          Pantau seluruh catatan absensi masuk dan pulang karyawan (WIB).
        </p>
      </div>

      <AbsensiAdminFilter
        key={`${selectedTanggal}-${selectedUserId}`}
        karyawanList={karyawanList}
        selectedTanggal={selectedTanggal}
        selectedUserId={selectedUserId}
        todayStr={jakartaNow.dateStr}
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {attendanceList.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-800">
              Tidak ada data absensi
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Belum ada catatan absensi yang cocok dengan filter yang dipilih.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3.5 sm:px-6">Tanggal</th>
                  <th className="px-4 py-3.5 sm:px-6">Karyawan</th>
                  <th className="px-4 py-3.5 sm:px-6">Jam Masuk</th>
                  <th className="px-4 py-3.5 sm:px-6">Jam Pulang</th>
                  <th className="px-4 py-3.5 sm:px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {attendanceList.map((row) => {
                  const prof = Array.isArray(row.profiles)
                    ? row.profiles[0]
                    : row.profiles;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900 sm:px-6">
                        {formatTanggalIndo(row.tanggal)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                        <p className="font-medium text-slate-900">
                          {prof?.nama || "Karyawan"}
                        </p>
                        {prof?.jabatan ? (
                          <p className="text-xs text-slate-500">
                            {prof.jabatan}
                          </p>
                        ) : null}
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

        {totalItems > 0 ? (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-600 sm:flex-row sm:px-6">
            <p>
              Menampilkan{" "}
              <span className="font-medium text-slate-900">{startIndex}</span>–
              <span className="font-medium text-slate-900">{endIndex}</span>{" "}
              dari{" "}
              <span className="font-medium text-slate-900">{totalItems}</span>{" "}
              catatan
            </p>

            <div className="flex items-center gap-2">
              {currentPage > 1 ? (
                <Link
                  href={buatUrlAbsensi(
                    currentPage - 1,
                    selectedTanggal,
                    selectedUserId
                  )}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Sebelumnya
                </Link>
              ) : (
                <span className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-400">
                  Sebelumnya
                </span>
              )}

              <span className="px-2 text-xs font-medium text-slate-700">
                Halaman {currentPage} / {totalPages}
              </span>

              {currentPage < totalPages ? (
                <Link
                  href={buatUrlAbsensi(
                    currentPage + 1,
                    selectedTanggal,
                    selectedUserId
                  )}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Berikutnya
                </Link>
              ) : (
                <span className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-400">
                  Berikutnya
                </span>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function AdminAbsensiPage(props: PageProps<"/admin/absensi">) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat data absensi...
        </div>
      }
    >
      <KontenAdminAbsensi searchParams={props.searchParams} />
    </Suspense>
  );
}
