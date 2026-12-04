import { Suspense } from "react";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatTanggalIndo } from "@/lib/datetime";
import {
  IzinAdminManager,
  type FilterStatus,
  type IzinAdminRow,
} from "@/components/admin/izin-admin-manager";

export const metadata: Metadata = {
  title: "Persetujuan Izin | AbsensiKu",
};

const VALID_FILTERS = new Set<FilterStatus>([
  "semua",
  "pending",
  "disetujui",
  "ditolak",
]);

async function KontenAdminIzin({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireRole("admin");
  const supabase = await createClient();
  const params = await searchParams;

  const rawStatus = String(params.status ?? "semua") as FilterStatus;
  const activeFilter: FilterStatus = VALID_FILTERS.has(rawStatus)
    ? rawStatus
    : "semua";

  let query = supabase
    .from("leave_requests")
    .select(
      "id, jenis, tanggal_mulai, tanggal_selesai, alasan, status, created_at, profiles(nama, jabatan)"
    )
    .order("created_at", { ascending: false });

  if (activeFilter !== "semua") {
    query = query.eq("status", activeFilter);
  }

  const { data: rows, error } = await query;

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Gagal memuat daftar pengajuan izin: {error.message}
      </div>
    );
  }

  // Urutkan agar status 'pending' selalu tampil paling atas, diikuti terbaru
  const sortedRows = [...(rows ?? [])].sort((a, b) => {
    const aPending = a.status === "pending" ? 0 : 1;
    const bPending = b.status === "pending" ? 0 : 1;
    if (aPending !== bPending) return aPending - bPending;
    return b.created_at.localeCompare(a.created_at);
  });

  const items: IzinAdminRow[] = sortedRows.map((row) => {
    const profileData = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles;

    return {
      id: row.id,
      namaKaryawan: profileData?.nama || "Karyawan",
      jabatan: profileData?.jabatan ?? "",
      jenis:
        row.jenis === "sakit" || row.jenis === "cuti" ? row.jenis : "izin",
      tanggalMulaiLabel: formatTanggalIndo(row.tanggal_mulai),
      tanggalSelesaiLabel: formatTanggalIndo(row.tanggal_selesai),
      isSameDay: row.tanggal_mulai === row.tanggal_selesai,
      alasan: row.alasan,
      status:
        row.status === "disetujui" || row.status === "ditolak"
          ? row.status
          : "pending",
    };
  });

  return <IzinAdminManager items={items} activeFilter={activeFilter} />;
}

export default function AdminIzinPage(props: PageProps<"/admin/izin">) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat daftar pengajuan izin...
        </div>
      }
    >
      <KontenAdminIzin searchParams={props.searchParams} />
    </Suspense>
  );
}
